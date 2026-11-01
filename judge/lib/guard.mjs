#!/usr/bin/env node
// Hook PreToolUse di Claude Code. Due strati di protezione, con due chiavi diverse:
//
// 1. File protetti (regole, giudici, configurazioni, CI, MCP). Sono "configurazione critica per la sicurezza"
//    (OWASP, Secure Coding with AI): cambiano solo con l'approvazione esplicita di una persona.
//    - In modalità interattiva (default / plan) l'hook lascia passare: sono le regole `ask` in
//      .claude/settings.json a mostrare il prompt alla persona, che approva o rifiuta.
//    - In ogni modalità senza persona nel loop (auto, acceptEdits, dontAsk, bypassPermissions) l'hook BLOCCA,
//      perché nessuno vedrebbe la domanda.
//    - JUDGE_UNLOCK=1 (impostato dalla persona all'avvio della sessione) disattiva questo strato.
//
// 2. Comandi riservati o pericolosi: --baseline / --relock, bypass dei giudici, push forzati, hook di git
//    saltati, scaricare-ed-eseguire, esfiltrazione di segreti. Bloccati sempre, in ogni modalità.
//
// Esce con codice 2 per bloccare; il messaggio su stderr arriva al modello.

import { readFileSync } from "node:fs";
import path from "node:path";
import { record } from "./audit.mjs";

const PROTECTED = [
  /^CLAUDE\.md$/,
  /^AGENTS\.md$/,
  /^security\/REVIEW_MANDATE\.md$/,
  /^judge\//,
  /^security\/FORBIDDEN\.md$/,
  /^security\/AI\.md$/,
  /^security\/semgrep\//,
  /^tsconfig(\.base)?\.json$/,
  /^eslint\.config\.(js|mjs|cjs)$/,
  /^knip\.json$/,
  /^\.dependency-cruiser\.cjs$/,
  /^\.jscpd\.json$/,
  /^vitest\.config\.ts$/,
  /^\.claude\//,
  /^\.conductor\//,
  /^\.mcp\.json$/,
  /^\.node-version$/,
  /^\.npmrc$/,
  /^\.github\//,
  /^package\.json$/,
  /^bun\.lock$/,
  /^bunfig\.toml$/,
  /^Dockerfile$/,
  /^docker-compose.*\.ya?ml$/,
];

const PROTECTED_RE = String.raw`(judge/|tsconfig(\.base)?\.json|eslint\.config|knip\.json|\.dependency-cruiser|\.jscpd|vitest\.config|CLAUDE\.md|AGENTS\.md|FORBIDDEN\.md|REVIEW_MANDATE\.md|security/AI\.md|security/semgrep|\.claude/|\.conductor/|\.mcp\.json|\.node-version|\.npmrc|bunfig\.toml|\.github/)`;
const SECRET_PATHS = String.raw`(\.env\b(?!\.example)|\.ssh|\.aws|\.gnupg|\.kube|\.netrc|\.npmrc|\.docker/config|\.config/gh|\.config/gcloud|id_rsa|id_ed25519|\.pem\b|\.key\b|Keychains)`;

const FORBIDDEN_COMMANDS = [
  { re: /judge\.sh[^\n]*--(baseline|relock)/, why: "`--baseline` e `--relock` li lancia solo la persona." },
  { re: /JUDGE_ALLOW_MISSING|JUDGE_UNLOCK/, why: "Le variabili di sblocco dei giudici le imposta solo la persona." },
  { re: /\brm\b[^\n]*\bjudge\b/, why: "Non si cancellano i giudici." },
  { re: /git\s+push[^\n]*(--force\b|--force-with-lease|-f\b)/, why: "Niente push forzati." },
  { re: /--no-verify/, why: "Non si saltano gli hook di git." },
  { re: new RegExp(String.raw`\bgit\s+(checkout|restore|reset)\s+[^\n]*` + PROTECTED_RE), why: "Non si ripristinano i file protetti alle spalle della persona." },
  { re: new RegExp(String.raw`(>|>>|\btee\b)\s*[^\n]*` + PROTECTED_RE), why: "Non si scrivono i file protetti dalla shell." },
  { re: new RegExp(String.raw`\b(sed|perl|python3?|ruby|node)\b[^\n]*(-i\b|writeFile)[^\n]*` + PROTECTED_RE), why: "Non si modificano i file protetti dalla shell." },
  { re: /\b(curl|wget)\b[^\n]*\|\s*(sudo\s+)?(ba|z|da)?sh\b/, why: "Scaricare ed eseguire in un colpo solo (curl | sh) è vietato: la persona scarica, legge, poi decide." },
  { re: /\b(ba|z)?sh\s+<\(\s*(curl|wget)\b/, why: "Scaricare ed eseguire in un colpo solo è vietato." },
  { re: new RegExp(String.raw`\b(curl|wget|nc|ncat|scp|rsync|ssh)\b[^\n]*` + SECRET_PATHS), why: "Un segreto o una credenziale non esce mai dalla macchina." },
  { re: new RegExp(String.raw`\b(cat|base64|xxd|od|hexdump|strings|cp|zip|tar)\b[^\n]*` + SECRET_PATHS), why: "Non si leggono né si copiano file di credenziali." },
  { re: /\b(printenv|env)\b\s*(\||>|$)/m, why: "Non si scarica l'ambiente intero: può contenere segreti. Leggere la singola variabile che serve." },
  { re: /\bclaude\s+mcp\s+add\b/, why: "I server MCP li aggiunge solo la persona, dopo averne letto le definizioni degli strumenti (security/AI.md)." },
  { re: /\bchmod\s+(\+x|[0-7]*7[0-7]*)\s+[^\n]*\/(tmp|Downloads)\//, why: "Non si rendono eseguibili file scaricati o temporanei." },
];

const NO_HUMAN_MODES = new Set(["auto", "acceptEdits", "dontAsk", "bypassPermissions"]);

let auditCtx = { root: process.cwd(), tool: "", what: "" };
function block(reason) {
  record(auditCtx.root, { tool: auditCtx.tool, blocked: true, what: auditCtx.what.slice(0, 500), reason });
  process.stderr.write(
    `BLOCCATO DALL'HOOK DI PROTEZIONE: ${reason}\n` +
      `Spiega alla persona cosa vorresti fare e perché; deciderà lei.\n`,
  );
  process.exit(2);
}

let input = "";
try {
  input = readFileSync(0, "utf8");
} catch {
  process.exit(0);
}
let payload;
try {
  payload = JSON.parse(input);
} catch {
  process.exit(0);
}

const tool = payload.tool_name ?? "";
const toolInput = payload.tool_input ?? {};
const mode = payload.permission_mode ?? "default";
const root = process.env.CLAUDE_PROJECT_DIR ?? payload.cwd ?? process.cwd();
const unlocked = process.env.JUDGE_UNLOCK === "1";
auditCtx = { root, tool, what: String(toolInput.file_path ?? toolInput.command ?? "") };

if (tool === "Edit" || tool === "Write") {
  const fp = toolInput.file_path ?? "";
  if (fp && !unlocked) {
    const rel = path.isAbsolute(fp) ? path.relative(root, fp) : fp;
    const norm = rel.split(path.sep).join("/");
    const isProtected = PROTECTED.some((re) => re.test(norm));
    if (isProtected && NO_HUMAN_MODES.has(mode)) {
      block(`il file "${norm}" è protetto e la sessione è in modalità "${mode}", senza una persona che possa approvare. In una sessione interattiva la persona riceverà la richiesta di approvazione.`);
    }
    // In modalità interattiva si lascia passare: la regola `ask` in .claude/settings.json chiede alla persona.
  }
}

if (tool === "Bash") {
  const cmd = String(toolInput.command ?? "");
  for (const { re, why } of FORBIDDEN_COMMANDS) {
    if (re.test(cmd)) block(why);
  }
}

process.exit(0);
