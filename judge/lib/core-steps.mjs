// Giudici del core: non dipendono dal linguaggio. File protetto.
//
// Ogni passo: { id, title, what, kind, run }
//   kind "zero"    → fallisce se count > 0
//   kind "ratchet" → fallisce se count > baseline[id]  (il cricchetto)
//   kind "budget"  → fallisce se count > budget         (budget dichiarato in map/MAP.yaml)
//   kind "info"    → non fallisce mai
// run(ctx) → { count, details: string[], note?: string, missing?: string }
//   missing = nome dello strumento non installato: il passo risulta "mancante" (fallisce, salvo JUDGE_ALLOW_MISSING=1)

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { ROOT, countLines, listDirs, readJSON, readMap, rel, requirementIds, scenarios, sha256File, walk } from "./util.mjs";

export const LOCKED_FILES = [
  "CLAUDE.md",
  "security/FORBIDDEN.md",
  "security/AI.md",
  "security/REVIEW_MANDATE.md",
  "AGENTS.md",
  "security/semgrep/forbidden.yaml",
  "security/semgrep/web.yaml",
  "security/semgrep/ai.yaml",
  "security/semgrep/logging.yaml",
  ".mcp.json",
  ".node-version",
  ".npmrc",
  "tsconfig.base.json",
  "tsconfig.json",
  "eslint.config.js",
  "knip.json",
  ".dependency-cruiser.cjs",
  ".jscpd.json",
  "vitest.config.ts",
  ".claude/settings.json",
  "judge/judge.sh",
  "judge/lib/run.mjs",
  "judge/lib/util.mjs",
  "judge/lib/core-steps.mjs",
  "judge/lib/chain-steps.mjs",
  "judge/lib/supply-steps.mjs",
  "judge/lib/audit.mjs",
  "judge/lib/review-bundle.mjs",
  "judge/lib/scenario-hash.mjs",
  "judge/lib/verdict.mjs",
  "judge/lib/guard.mjs",
  "judge/lib/impact.mjs",
  "judge/lib/map-render.mjs",
  "judge/packs/ts-strict.mjs",
];

export function currentLocks() {
  const locks = {};
  for (const f of LOCKED_FILES) {
    const p = path.join(ROOT, f);
    if (existsSync(p)) locks[f] = sha256File(p);
  }
  return locks;
}

// Il runtime è parte della configurazione: la stessa versione maggiore ovunque (workspace, CI, macchine),
// altrimenti i giudici possono dare verdetti diversi per motivi che non c'entrano col codice.
const nodeVersion = {
  id: "node-version",
  title: "Versione di Node",
  what: "La versione maggiore in esecuzione è quella dichiarata in .node-version, e engines in package.json concorda",
  kind: "zero",
  run() {
    const p = path.join(ROOT, ".node-version");
    const details = [];
    if (!existsSync(p)) return { count: 1, details: [".node-version manca: la versione di Node va dichiarata (solo la maggiore, es. 24)"] };
    const declared = readFileSync(p, "utf8").trim().replace(/^v/, "");
    const major = declared.split(".")[0];
    if (!/^\d+$/.test(major)) details.push(`.node-version contiene "${declared}": serve un numero di versione maggiore`);
    const running = process.versions.node.split(".")[0];
    if (running !== major) details.push(`in esecuzione Node ${process.versions.node}, dichiarato ${major}: installare node@${major} (brew install node@${major}) e metterlo nel PATH`);
    const pkg = readJSON(path.join(ROOT, "package.json"), {});
    const engines = pkg.engines?.node ?? "";
    if (!engines.includes(major)) details.push(`engines.node in package.json è "${engines}", non concorda con .node-version (${major})`);
    const npmrc = path.join(ROOT, ".npmrc");
    if (!existsSync(npmrc) || !/^\s*engine-strict\s*=\s*true/m.test(readFileSync(npmrc, "utf8"))) details.push(".npmrc senza engine-strict=true: npm non rifiuterebbe una versione sbagliata");
    return { count: details.length, details, note: `Node ${process.versions.node}, dichiarato ${major}` };
  },
};

const configLock = {
  id: "config-lock",
  title: "Lucchetto delle configurazioni",
  what: "I file dei giudici e delle loro configurazioni sono quelli riconosciuti dalla persona (--relock)",
  kind: "zero",
  run() {
    const saved = readJSON(path.join(ROOT, "judge", "locks.json"), {});
    const now = currentLocks();
    const details = [];
    for (const [f, h] of Object.entries(now)) {
      if (!(f in saved)) details.push(`${f}: nuovo, non riconosciuto`);
      else if (saved[f] !== h) details.push(`${f}: modificato rispetto al lucchetto`);
    }
    for (const f of Object.keys(saved)) if (!(f in now)) details.push(`${f}: rimosso`);
    return { count: details.length, details };
  },
};

const mapStep = {
  id: "map",
  title: "Mappa ↔ cartelle ↔ requisiti",
  what: "Ogni modulo ha la sua cartella in src/ e viceversa; ogni reason cita requisiti attivi; allowed_deps cita moduli esistenti",
  kind: "zero",
  run() {
    const map = readMap();
    const mods = Object.keys(map.modules);
    const dirs = listDirs(path.join(ROOT, "src"));
    const { active, removed } = requirementIds();
    const details = [];
    for (const d of dirs) if (!mods.includes(d)) details.push(`src/${d}/ esiste ma non è nella mappa`);
    for (const m of mods) {
      const mod = map.modules[m] ?? {};
      if (!dirs.includes(m)) details.push(`modulo "${m}" nella mappa ma src/${m}/ non esiste`);
      if (!mod.purpose) details.push(`modulo "${m}": manca purpose`);
      const reasons = Array.isArray(mod.reason) ? mod.reason : mod.reason ? [mod.reason] : [];
      if (reasons.length === 0) details.push(`modulo "${m}": nessun requisito in reason (morto per definizione)`);
      for (const r of reasons) {
        if (removed.has(r)) details.push(`modulo "${m}": il requisito ${r} è stato rimosso`);
        else if (!active.has(r)) details.push(`modulo "${m}": il requisito ${r} non esiste in intent/REQUIREMENTS.md`);
      }
      for (const d of mod.allowed_deps ?? []) {
        if (!mods.includes(d)) details.push(`modulo "${m}": allowed_deps cita "${d}" che non è un modulo`);
        if (d === m) details.push(`modulo "${m}": dipende da se stesso`);
      }
    }
    return { count: details.length, details, note: `${mods.length} moduli, ${active.size} requisiti attivi` };
  },
};

const specsStep = {
  id: "specs",
  title: "Scenari ↔ test",
  what: "Ogni scenario attivo ha un test che lo cita per ID; ogni test cita uno scenario esistente",
  kind: "zero",
  run() {
    const list = scenarios();
    const tests = walk(path.join(ROOT, "tests"), (p) => /\.test\.(ts|tsx|js|mjs)$/.test(p));
    const cited = new Map();
    for (const t of tests) {
      const ids = new Set(readFileSync(t, "utf8").match(/\bS-\d{3,}\b/g) ?? []);
      for (const id of ids) cited.set(id, [...(cited.get(id) ?? []), rel(t)]);
    }
    const details = [];
    const known = new Set(list.map((s) => s.id));
    for (const s of list) {
      if (s.status === "attivo" && !cited.has(s.id)) details.push(`${s.id} (${s.title}) è attivo ma nessun test lo cita`);
    }
    for (const [id, files] of cited) {
      if (!known.has(id)) details.push(`${files.join(", ")} cita ${id} che non esiste in specs/SCENARIOS.md`);
    }
    const dup = list.map((s) => s.id).filter((id, i, a) => a.indexOf(id) !== i);
    for (const id of new Set(dup)) details.push(`${id} compare più volte in specs/SCENARIOS.md`);
    const active = list.filter((s) => s.status === "attivo").length;
    return { count: details.length, details, note: `${active} scenari attivi, ${list.length - active} in bozza, ${tests.length} file di test` };
  },
};

const depsJustified = {
  id: "deps-justified",
  title: "Dipendenze giustificate",
  what: "Ogni pacchetto in package.json ha una riga in DEPENDENCIES.md",
  kind: "zero",
  run() {
    const pkg = readJSON(path.join(ROOT, "package.json"), {});
    const docPath = path.join(ROOT, "DEPENDENCIES.md");
    const doc = existsSync(docPath) ? readFileSync(docPath, "utf8") : "";
    const names = [...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})];
    const details = [];
    const justified = new Set();
    for (const line of doc.split("\n")) {
      const m = line.match(/^\|\s*([^|]+?)\s*\|/);
      if (m) justified.add(m[1].trim());
    }
    for (const n of names) if (!justified.has(n)) details.push(`"${n}" è installato ma non ha una riga in DEPENDENCIES.md`);
    const extra = [...justified].filter((n) => !names.includes(n) && !["Pacchetto", "Strumento", "semgrep", "gitleaks"].includes(n) && !/^-+$/.test(n));
    const note = extra.length ? `avviso: in DEPENDENCIES.md ma non installati: ${extra.join(", ")}` : `${names.length} pacchetti, tutti giustificati`;
    return { count: details.length, details, note };
  },
};

const escapeHatches = {
  id: "escape-hatches",
  title: "Vie d'uscita dagli strumenti",
  what: "Nessun @ts-ignore, @ts-nocheck, @ts-expect-error, eslint-disable, test .skip/.only",
  kind: "zero",
  run() {
    const files = [
      ...walk(path.join(ROOT, "src"), (p) => /\.(ts|tsx|js|mjs|cjs)$/.test(p)),
      ...walk(path.join(ROOT, "tests"), (p) => /\.(ts|tsx|js|mjs|cjs)$/.test(p)),
    ];
    const patterns = [
      [/@ts-ignore/, "@ts-ignore"],
      [/@ts-nocheck/, "@ts-nocheck"],
      [/@ts-expect-error/, "@ts-expect-error"],
      [/eslint-disable/, "eslint-disable"],
      [/\b(it|test|describe)\.(skip|only)\(/, "test .skip/.only"],
      [/\bxit\(|\bxdescribe\(/, "test disattivato (xit/xdescribe)"],
    ];
    const details = [];
    for (const f of files) {
      const lines = readFileSync(f, "utf8").split("\n");
      lines.forEach((l, i) => {
        for (const [re, label] of patterns) if (re.test(l)) details.push(`${rel(f)}:${i + 1} ${label}`);
      });
    }
    return { count: details.length, details };
  },
};

// OWASP (Secure Coding with AI): caratteri invisibili e di inversione bidirezionale possono nascondere
// istruzioni o far leggere il codice in modo diverso da come viene eseguito.
const hiddenChars = {
  id: "hidden-chars",
  title: "Caratteri invisibili",
  what: "Nessun carattere zero-width, bidi override o tag Unicode nei sorgenti, nei test, nelle regole e nelle intenzioni",
  kind: "zero",
  run() {
    const dirs = ["src", "tests", "intent", "specs", "map", "security", ".claude", ".conductor", "judge"];
    const files = [
      ...dirs.flatMap((d) => walk(path.join(ROOT, d), (p) => /\.(ts|tsx|js|mjs|cjs|json|md|ya?ml|toml|sh)$/.test(p))),
      ...["CLAUDE.md", "README.md", "package.json", "DEPENDENCIES.md"].map((f) => path.join(ROOT, f)).filter(existsSync),
    ];
    // Costruita dai code point, così questo file non contiene i caratteri che cerca.
    // zero-width: U+200B U+200C U+200D U+2060 U+FEFF (non all'inizio del file) · bidi: U+202A–U+202E U+2066–U+2069 · tag: U+E0001, U+E0020–U+E007F
    const cp = (n) => String.fromCodePoint(n);
    const re = new RegExp(
      `[${cp(0x200b)}${cp(0x200c)}${cp(0x200d)}${cp(0x2060)}]|[${cp(0x202a)}-${cp(0x202e)}]|[${cp(0x2066)}-${cp(0x2069)}]|${cp(0xe0001)}|[${cp(0xe0020)}-${cp(0xe007f)}]`,
      "u",
    );
    const bom = cp(0xfeff);
    const details = [];
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      const lines = text.split("\n");
      lines.forEach((l, i) => {
        const body = i === 0 && l.startsWith(bom) ? l.slice(1) : l;
        const m = body.match(re);
        if (m) details.push(`${rel(f)}:${i + 1} U+${m[0].codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`);
        else if (l.includes(bom) && !(i === 0 && l.startsWith(bom))) details.push(`${rel(f)}:${i + 1} U+FEFF`);
      });
    }
    return { count: details.length, details: details.slice(0, 40), note: `${files.length} file controllati` };
  },
};

// OWASP: segnalare cancellazioni di test e cali del numero di asserzioni.
const testCount = {
  id: "test-count",
  title: "Numero di test",
  what: "I casi di test non diminuiscono rispetto alla baseline (un test cancellato o disattivato è una decisione della persona)",
  kind: "floor",
  run() {
    const files = walk(path.join(ROOT, "tests"), (p) => /\.test\.(ts|tsx|js|mjs)$/.test(p));
    let tests = 0;
    let expects = 0;
    for (const f of files) {
      const t = readFileSync(f, "utf8");
      tests += (t.match(/^\s*(it|test)\s*\(/gm) ?? []).length;
      expects += (t.match(/\bexpect\s*\(/g) ?? []).length;
    }
    return { count: tests, details: [], note: `${tests} casi, ${expects} asserzioni, ${files.length} file` };
  },
};

const sizeLoc = {
  id: "size-loc",
  title: "Righe di codice in src/",
  what: "Sotto il budget src_loc dichiarato nella mappa",
  kind: "budget",
  budget: (map) => map.budgets?.src_loc ?? Infinity,
  run() {
    const files = walk(path.join(ROOT, "src"), (p) => /\.(ts|tsx|js|mjs|cjs)$/.test(p) && !/\.test\./.test(p));
    let total = 0;
    const per = [];
    for (const f of files) {
      const n = countLines(f);
      total += n;
      per.push([rel(f), n]);
    }
    per.sort((a, b) => b[1] - a[1]);
    const details = per.slice(0, 10).map(([f, n]) => `${n}\t${f}`);
    return { count: total, details, note: `${files.length} file; i 10 più grandi sopra` };
  },
};

const sizeDeps = {
  id: "size-deps-runtime",
  title: "Dipendenze runtime",
  what: "Sotto il budget runtime_dependencies",
  kind: "budget",
  budget: (map) => map.budgets?.runtime_dependencies ?? Infinity,
  run() {
    const pkg = readJSON(path.join(ROOT, "package.json"), {});
    const names = Object.keys(pkg.dependencies ?? {});
    return { count: names.length, details: names.map((n) => `${n} ${pkg.dependencies[n]}`) };
  },
};

const sizeDevDeps = {
  id: "size-deps-dev",
  title: "Dipendenze di sviluppo",
  what: "Sotto il budget dev_dependencies",
  kind: "budget",
  budget: (map) => map.budgets?.dev_dependencies ?? Infinity,
  run() {
    const pkg = readJSON(path.join(ROOT, "package.json"), {});
    const names = Object.keys(pkg.devDependencies ?? {});
    return { count: names.length, details: names.map((n) => `${n} ${pkg.devDependencies[n]}`) };
  },
};

export const coreSteps = [nodeVersion, configLock, mapStep, specsStep, depsJustified, escapeHatches, hiddenChars, testCount, sizeLoc, sizeDeps, sizeDevDeps];
