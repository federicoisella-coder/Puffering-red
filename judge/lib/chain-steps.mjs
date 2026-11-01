// Giudici della catena delle intenzioni e del perimetro: requisito → scenario → test → modulo → threat model,
// delta dichiarato ↔ file toccati, programma che parte, CI inchiodata. Non dipendono dal linguaggio. File protetto.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { scenarioBlocks } from "./scenario-hash.mjs";
import { ROOT, git, gitBase, readJSON, readMap, rel, requirementIds, run, scenarios, walk } from "./util.mjs";

// ───────────────────────────── scope: delta dichiarato ↔ file toccati ─────────────────────────────
// /impact scrive intent/CHANGE.md con i moduli che la modifica toccherà. Su un branch, ogni file cambiato in src/
// deve appartenere a un modulo dichiarato. OWASP: "edit files outside the requested scope" è un segnale d'allarme.
const ALWAYS_ALLOWED = [/^tests\//, /^specs\//, /^intent\//, /^map\//, /^DEPENDENCIES\.md$/, /^package(-lock)?\.json$/, /^\.env\.example$/, /^README\.md$/, /^security\/THREAT_MODEL\.md$/, /^VERDICT\.md$/, /^GARDEN\.md$/];

function parseChange() {
  const p = path.join(ROOT, "intent", "CHANGE.md");
  if (!existsSync(p)) return null;
  const text = readFileSync(p, "utf8");
  const list = (label) => {
    const m = text.match(new RegExp(`^${label}:\\s*(.*)$`, "mi"));
    if (!m) return [];
    return m[1]
      .split(/[,\s]+/)
      .map((s) => s.trim())
      .filter((s) => s && s !== "—" && s !== "-" && s.toLowerCase() !== "nessuno");
  };
  return { modules: [...list("Moduli toccati"), ...list("Nuovi moduli")], paths: list("Altri percorsi") };
}

const scope = {
  id: "scope",
  title: "Perimetro della modifica",
  what: "Su un branch, ogni file toccato in src/ appartiene a un modulo dichiarato in intent/CHANGE.md (scritto da /impact)",
  kind: "zero",
  run() {
    const base = gitBase();
    const branch = git(["rev-parse", "--abbrev-ref", "HEAD"]).trim();
    if (!base || !branch || branch === base) return { count: 0, details: [], note: `sul branch di base (${base ?? "nessuno"}): niente da confrontare` };
    const changed = git(["diff", "--name-only", base]).split("\n").map((s) => s.trim()).filter(Boolean);
    const untracked = git(["ls-files", "--others", "--exclude-standard"]).split("\n").map((s) => s.trim()).filter(Boolean);
    const files = [...new Set([...changed, ...untracked])];
    const srcFiles = files.filter((f) => f.startsWith("src/"));
    const change = parseChange();
    const details = [];
    if (srcFiles.length && !change) {
      return { count: srcFiles.length, details: srcFiles.slice(0, 40).map((f) => `${f} toccato senza un delta dichiarato: lancia /impact (scrive intent/CHANGE.md)`), note: `${files.length} file diversi da ${base}` };
    }
    if (!change) return { count: 0, details: [], note: `${files.length} file diversi da ${base}, nessuno in src/` };
    const declared = new Set(change.modules);
    for (const f of srcFiles) {
      const mod = f.match(/^src\/([^/]+)\//)?.[1];
      if (!mod) details.push(`${f}: file fuori da un modulo`);
      else if (!declared.has(mod)) details.push(`${f}: il modulo "${mod}" non è tra quelli dichiarati in intent/CHANGE.md (${[...declared].join(", ") || "nessuno"})`);
    }
    for (const f of files) {
      if (f.startsWith("src/")) continue;
      if (ALWAYS_ALLOWED.some((re) => re.test(f))) continue;
      if (change.paths.some((p) => f === p || f.startsWith(p.replace(/\/?$/, "/")))) continue;
      details.push(`${f}: toccato fuori da src/ e non elencato in "Altri percorsi" di intent/CHANGE.md`);
    }
    return { count: details.length, details: details.slice(0, 40), note: `${files.length} file diversi da ${base}; dichiarati: ${[...declared].join(", ") || "nessun modulo"}` };
  },
};

// ───────────────────────────── scenario-sync: impronta dello scenario nel test ─────────────────────────────
const scenarioSync = {
  id: "scenario-sync",
  title: "Scenari ↔ test, impronta",
  what: "Ogni test porta l'impronta dello scenario che implementa; se lo scenario cambia, il test risulta da rigenerare",
  kind: "zero",
  run() {
    const blocks = scenarioBlocks(ROOT);
    const active = new Set(scenarios().filter((s) => s.status === "attivo").map((s) => s.id));
    const tests = walk(path.join(ROOT, "tests"), (p) => /\.test\.(ts|tsx|js|mjs)$/.test(p));
    const details = [];
    const covered = new Set();
    for (const t of tests) {
      const text = readFileSync(t, "utf8");
      const stamps = [...text.matchAll(/^\/\/\s*scenario:\s*(S-\d+)\s+([0-9a-f]{12})\s*$/gm)];
      const cited = new Set(text.match(/\bS-\d{3,}\b/g) ?? []);
      for (const id of cited) {
        if (!active.has(id)) continue;
        const stamp = stamps.find((m) => m[1] === id);
        if (!stamp) details.push(`${rel(t)}: cita ${id} ma non ha l'impronta (riga "// scenario: ${id} <hash>", da node judge/lib/scenario-hash.mjs ${id})`);
        else if (blocks[id] && stamp[2] !== blocks[id].hash) details.push(`${rel(t)}: ${id} è cambiato dopo il test (impronta ${stamp[2]} ≠ ${blocks[id].hash}); rigenerare con /scenario ${id}`);
        else covered.add(id);
      }
    }
    return { count: details.length, details: details.slice(0, 40), note: `${covered.size} scenari con impronta valida` };
  },
};

// ───────────────────────────── requirements: requisito ↔ scenario ─────────────────────────────
const requirements = {
  id: "requirements",
  title: "Requisiti ↔ scenari",
  what: "Ogni requisito attivo ha almeno uno scenario attivo; nessuno scenario attivo cita un requisito rimosso o inesistente",
  kind: "zero",
  run() {
    const { active, removed } = requirementIds();
    const text = existsSync(path.join(ROOT, "specs", "SCENARIOS.md")) ? readFileSync(path.join(ROOT, "specs", "SCENARIOS.md"), "utf8") : "";
    const details = [];
    const coveredReqs = new Set();
    for (const b of text.split(/^## /m).slice(1)) {
      const id = b.match(/^(S-\d+)/)?.[1];
      if (!id) continue;
      const status = b.match(/^Stato:\s*(\S+)/m)?.[1] ?? "attivo";
      const reqs = (b.match(/^Requisit[oi]:\s*(.*)$/m)?.[1] ?? "").match(/R-\d+/g) ?? [];
      if (status !== "attivo") continue;
      if (reqs.length === 0) details.push(`${id} è attivo ma non cita nessun requisito (riga "Requisito: R-xxx")`);
      for (const r of reqs) {
        if (removed.has(r)) details.push(`${id} è attivo ma cita ${r}, che è stato rimosso`);
        else if (!active.has(r)) details.push(`${id} cita ${r}, che non esiste in intent/REQUIREMENTS.md`);
        else coveredReqs.add(r);
      }
    }
    for (const r of active) if (!coveredReqs.has(r)) details.push(`${r} è attivo ma nessuno scenario attivo lo copre`);
    // ICM: riferimenti in una direzione sola. Gli scenari citano i requisiti; i requisiti non elencano scenari.
    const reqText = existsSync(path.join(ROOT, "intent", "REQUIREMENTS.md")) ? readFileSync(path.join(ROOT, "intent", "REQUIREMENTS.md"), "utf8") : "";
    reqText.split("\n").forEach((l, i) => {
      if (/^Scenari?:\s*S-\d+/i.test(l)) details.push(`intent/REQUIREMENTS.md:${i + 1} elenca scenari: la direzione canonica è scenario → requisito (riga "Requisito:" in SCENARIOS.md); togliere la riga`);
    });
    return { count: details.length, details: details.slice(0, 40), note: `${coveredReqs.size}/${active.size} requisiti attivi coperti` };
  },
};

// ───────────────────────────── surface: rotte nel codice ↔ exposes ↔ threat model ─────────────────────────────
const ROUTE_PATTERNS = [
  // express / hono / fastify / koa-router: app.get("/x", …), router.post('/y', …), app.route("/z")
  { re: /\b(?:app|router|server|api|r|fastify|hono)\.(get|post|put|patch|delete|all|options|head)\s*\(\s*(['"`])([^'"`]+)\2/g, method: (m) => m[1].toUpperCase(), path: (m) => m[3] },
  { re: /\.route\s*\(\s*(['"`])([^'"`]+)\1/g, method: () => "*", path: (m) => m[2] },
];

function detectRoutes() {
  const files = walk(path.join(ROOT, "src"), (p) => /\.(ts|tsx|js|mjs)$/.test(p));
  const routes = [];
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    for (const pat of ROUTE_PATTERNS) {
      for (const m of text.matchAll(pat.re)) routes.push({ file: rel(f), method: pat.method(m), path: pat.path(m) });
    }
    // Next.js / Remix-style file routes: src/<mod>/**/route.ts exporting GET/POST…
    if (/\/route\.(ts|js)$/.test(f)) {
      for (const m of text.matchAll(/export\s+(?:async\s+)?function\s+(GET|POST|PUT|PATCH|DELETE)\b/g)) {
        routes.push({ file: rel(f), method: m[1], path: "/" + rel(f).replace(/^src\/[^/]+\//, "").replace(/\/route\.(ts|js)$/, "") });
      }
    }
  }
  return routes;
}

function globToRe(s) {
  return new RegExp("^" + s.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$");
}

const surface = {
  id: "surface",
  title: "Superficie d'attacco",
  what: "Ogni rotta trovata nel codice è dichiarata in exposes del suo modulo; ogni chiave exposes compare nel threat model",
  kind: "zero",
  run() {
    const map = readMap();
    const tm = existsSync(path.join(ROOT, "security", "THREAT_MODEL.md")) ? readFileSync(path.join(ROOT, "security", "THREAT_MODEL.md"), "utf8").replace(/`/g, "").toLowerCase() : "";
    const details = [];
    const keysByModule = {};
    for (const [name, mod] of Object.entries(map.modules)) {
      keysByModule[name] = (mod.exposes ?? []).map((e) => String(e).split(" — ")[0].trim());
      for (const key of keysByModule[name]) {
        if (!tm.includes(key.toLowerCase())) details.push(`modulo "${name}": la chiave exposes "${key}" non compare in security/THREAT_MODEL.md`);
      }
    }
    const routes = detectRoutes();
    for (const r of routes) {
      const mod = r.file.match(/^src\/([^/]+)\//)?.[1];
      const keys = keysByModule[mod] ?? [];
      const ok = keys.some((k) => {
        const m = k.match(/^http\s+(\S+)\s+(\S+)/i);
        if (!m) return false;
        const [, method, pat] = m;
        return (method === "*" || method.toUpperCase() === r.method || r.method === "*") && globToRe(pat).test(r.path);
      });
      if (!ok) details.push(`${r.file}: rotta ${r.method} ${r.path} non dichiarata in exposes del modulo "${mod}" (chiave "http ${r.method} ${r.path}")`);
    }
    return { count: details.length, details: details.slice(0, 40), note: `${routes.length} rotte trovate nel codice, ${Object.values(keysByModule).flat().length} chiavi exposes` };
  },
};

// ───────────────────────────── smoke: il programma parte ─────────────────────────────
const smoke = {
  id: "smoke",
  title: "Il programma parte",
  what: "`bun run smoke` termina con esito 0 entro 20 secondi (avvio reale, non solo compilazione)",
  kind: "zero",
  run() {
    const pkg = readJSON(path.join(ROOT, "package.json"), {});
    if (!pkg.scripts?.smoke) return { count: 1, details: ['manca lo script "smoke" in package.json (per un CLI: eseguirlo con argomenti innocui; per un servizio: avviare, interrogare /health, fermare)'] };
    const r = run("bun", ["run", "--silent", "smoke"], { timeout: 20000, env: { ...process.env, NODE_ENV: "test", FORCE_COLOR: "0" } });
    if (r.code === 0) return { count: 0, details: [], note: (r.out.trim().split("\n").at(-1) ?? "").slice(0, 120) };
    const tail = (r.err || r.out).trim().split("\n").slice(-8);
    return { count: 1, details: [r.code === -1 ? "timeout o avvio fallito" : `uscita con codice ${r.code}`, ...tail] };
  },
};

// ───────────────────────────── ci-pinned: GitHub Actions inchiodate a un commit ─────────────────────────────
const ciPinned = {
  id: "ci-pinned",
  title: "CI inchiodata",
  what: "Ogni action in .github/workflows è riferita a un commit SHA (non a un tag mobile) e usa .node-version",
  kind: "zero",
  run() {
    const files = walk(path.join(ROOT, ".github", "workflows"), (p) => /\.ya?ml$/.test(p));
    if (!files.length) return { count: 0, details: [], note: "nessun workflow" };
    const details = [];
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      text.split("\n").forEach((l, i) => {
        const m = l.match(/^\s*-?\s*uses:\s*([^\s#]+)/);
        if (!m) return;
        const ref = m[1];
        if (ref.startsWith("./") || ref.startsWith("docker://")) return;
        if (!/@[0-9a-f]{40}$/.test(ref)) details.push(`${rel(f)}:${i + 1} "${ref}" non è inchiodata a un commit SHA di 40 caratteri (OWASP: i tag si possono spostare)`);
      });
      if (/setup-node/.test(text) && !/node-version-file:\s*['"]?\.node-version/.test(text)) details.push(`${rel(f)}: setup-node senza "node-version-file: .node-version" (la versione va presa dal file, non ripetuta)`);
    }
    return { count: details.length, details, note: `${files.length} workflow` };
  },
};

// ───────────────────────────── context-budget: quanto legge il modello ─────────────────────────────
// ICM: "layered context loading". Il contesto che il modello carica a ogni turno e a ogni /impact è una dimensione
// che cresce come il codice, e ha un budget nella mappa.
const ALWAYS_LOADED = ["CLAUDE.md"];
const IMPACT_CONTEXT = ["map/MAP.yaml", "intent/PROJECT.md", "intent/REQUIREMENTS.md", "intent/DECISIONS.md", "intent/ROADMAP.md", "intent/STATE.md", "intent/CHANGE.md", "security/THREAT_MODEL.md", "security/FORBIDDEN.md", "specs/SCENARIOS.md"];
const countFile = (f) => (existsSync(path.join(ROOT, f)) ? readFileSync(path.join(ROOT, f), "utf8").split("\n").filter((l) => l.trim()).length : 0);

const contextBudget = {
  id: "context-budget",
  title: "Contesto caricato",
  what: "CLAUDE.md (ogni turno) e i file letti da /impact restano sotto i budget always_loaded_lines e impact_context_lines della mappa",
  kind: "zero",
  run({ map }) {
    const b = map.budgets ?? {};
    const always = ALWAYS_LOADED.reduce((n, f) => n + countFile(f), 0);
    const per = IMPACT_CONTEXT.map((f) => [f, countFile(f)]);
    const impact = per.reduce((n, [, c]) => n + c, 0);
    const details = [];
    if (b.always_loaded_lines && always > b.always_loaded_lines) details.push(`CLAUDE.md: ${always} righe, budget ${b.always_loaded_lines}. Si legge a ogni turno: spostare il dettaglio in un file letto solo quando serve.`);
    if (b.impact_context_lines && impact > b.impact_context_lines) {
      details.push(`contesto di /impact: ${impact} righe, budget ${b.impact_context_lines}. I più grandi: ${per.sort((x, y) => y[1] - x[1]).slice(0, 3).map(([f, c]) => `${f} (${c})`).join(", ")}. Rimedi: requisiti e decisioni rimossi in un archivio, scenari chiusi in un file a parte, sezioni invece di file interi.`);
    }
    return { count: details.length, details, note: `CLAUDE.md ${always}/${b.always_loaded_lines ?? "—"} · /impact ${impact}/${b.impact_context_lines ?? "—"} righe (~${Math.round(impact * 10)} token)` };
  },
};

export const chainSteps = [contextBudget, scope, requirements, scenarioSync, surface, smoke, ciPinned];
