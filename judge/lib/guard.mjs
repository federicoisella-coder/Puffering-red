#!/usr/bin/env node
// Hook PreToolUse di Claude Code: impedisce al modello di toccare i file protetti e di lanciare
// i comandi riservati alla persona (--baseline, --relock, bypass dei giudici).
// Esce con codice 2 per bloccare; il messaggio su stderr arriva al modello.
// Sblocco consapevole: avviare la sessione con JUDGE_UNLOCK=1.

import { readFileSync } from "node:fs";
import path from "node:path";

const PROTECTED = [
  /^CLAUDE\.md$/,
  /^judge\//,
  /^security\/FORBIDDEN\.md$/,
  /^security\/semgrep\//,
  /^tsconfig(\.base)?\.json$/,
  /^eslint\.config\.(js|mjs|cjs)$/,
  /^knip\.json$/,
  /^\.dependency-cruiser\.cjs$/,
  /^\.jscpd\.json$/,
  /^vitest\.config\.ts$/,
  /^\.claude\/settings\.json$/,
  /^\.claude\/commands\//,
  /^\.conductor\/settings\.toml$/,
];

const FORBIDDEN_COMMANDS = [
  { re: /judge\.sh[^\n]*--(baseline|relock)/, why: "`--baseline` e `--relock` li lancia solo la persona." },
  { re: /JUDGE_ALLOW_MISSING|JUDGE_UNLOCK/, why: "Le variabili di sblocco dei giudici le imposta solo la persona." },
  { re: /\brm\b[^\n]*\bjudge\b/, why: "Non si cancellano i giudici." },
  { re: /git\s+push[^\n]*(--force|-f\b)/, why: "Niente push forzati." },
  { re: /--no-verify/, why: "Non si saltano gli hook di git." },
  { re: /\bgit\s+(checkout|restore)\s+[^\n]*(judge\/|tsconfig|eslint\.config|knip\.json|\.dependency-cruiser|\.jscpd|CLAUDE\.md|FORBIDDEN\.md)/, why: "Non si ripristinano i file protetti alle spalle della persona." },
  { re: /(>|>>|\btee\b)\s*[^\n]*(judge\/|tsconfig(\.base)?\.json|eslint\.config|knip\.json|\.dependency-cruiser\.cjs|\.jscpd\.json|CLAUDE\.md|FORBIDDEN\.md|\.claude\/settings\.json)/, why: "Non si scrivono i file protetti dalla shell." },
  { re: /\b(sed|perl|python3?)\b[^\n]*-i[^\n]*(judge\/|tsconfig|eslint\.config|knip\.json|\.dependency-cruiser|\.jscpd|CLAUDE\.md|FORBIDDEN\.md)/, why: "Non si modificano i file protetti dalla shell." },
];

function block(reason) {
  process.stderr.write(
    `BLOCCATO DALL'HOOK DI PROTEZIONE: ${reason}\n` +
      `Questo file o comando è riservato alla persona. Spiega cosa vorresti cambiare e perché; deciderà lei.\n`,
  );
  process.exit(2);
}

if (process.env.JUDGE_UNLOCK === "1") process.exit(0);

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
const root = process.env.CLAUDE_PROJECT_DIR ?? payload.cwd ?? process.cwd();

if (tool === "Edit" || tool === "Write") {
  const fp = toolInput.file_path ?? "";
  if (fp) {
    const rel = path.isAbsolute(fp) ? path.relative(root, fp) : fp;
    const norm = rel.split(path.sep).join("/");
    if (PROTECTED.some((re) => re.test(norm))) block(`il file "${norm}" è protetto.`);
  }
}

if (tool === "Bash") {
  const cmd = String(toolInput.command ?? "");
  for (const { re, why } of FORBIDDEN_COMMANDS) {
    if (re.test(cmd)) block(why);
  }
}

process.exit(0);
