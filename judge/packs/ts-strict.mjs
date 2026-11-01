// Pacchetto TypeScript strict: i giudici che dipendono dallo stack. File protetto.
import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { OUT, ROOT, readJSON, run, which, writeJSON } from "../lib/util.mjs";

const bunx = (args) => run("bunx", ["--no-install", ...args]);

export const REQUIRED_TS_FLAGS = {
  strict: true,
  noUncheckedIndexedAccess: true,
  exactOptionalPropertyTypes: true,
  noImplicitReturns: true,
  noFallthroughCasesInSwitch: true,
  noImplicitOverride: true,
  noPropertyAccessFromIndexSignature: true,
  useUnknownInCatchVariables: true,
  noUnusedLocals: true,
  noUnusedParameters: true,
  allowUnreachableCode: false,
  allowUnusedLabels: false,
  isolatedModules: true,
};

export const tools = [
  { bin: "bun", how: "brew install oven-sh/bun/bun" },
  { bin: "semgrep", how: "brew install semgrep   (oppure: pip install semgrep)" },
  { bin: "gitleaks", how: "brew install gitleaks" },
];

const configFlags = {
  id: "config-flags",
  title: "Severità effettiva del compilatore",
  what: "I flag di severità sono accesi nella configurazione effettiva (tsc --showConfig), non solo nel file",
  kind: "zero",
  run() {
    const r = bunx(["tsc", "--showConfig"]);
    if (r.code !== 0) return { count: 1, details: ["tsc --showConfig non riesce: " + (r.err || r.out).trim().slice(0, 300)] };
    const cfg = JSON.parse(r.out).compilerOptions ?? {};
    const details = [];
    for (const [k, v] of Object.entries(REQUIRED_TS_FLAGS)) {
      if (cfg[k] !== v) details.push(`${k} dovrebbe essere ${v}, è ${cfg[k] === undefined ? "assente" : cfg[k]}`);
    }
    return { count: details.length, details };
  },
};

const typecheck = {
  id: "typecheck",
  title: "Compilatore",
  what: "Zero errori di tipo (tsc --noEmit)",
  kind: "zero",
  run() {
    const r = bunx(["tsc", "--noEmit", "--pretty", "false"]);
    const lines = (r.out + r.err).split("\n").filter((l) => /error TS\d+/.test(l));
    return { count: lines.length, details: lines.slice(0, 40) };
  },
};

const lint = {
  id: "lint",
  title: "Linter",
  what: "Zero errori e avvisi eslint (any, cast, pattern pericolosi, regole severe sui tipi)",
  kind: "zero",
  run() {
    const r = bunx(["eslint", "src", "tests", "--format", "json", "--max-warnings", "0"]);
    let results;
    try {
      results = JSON.parse(r.out);
    } catch {
      return { count: 1, details: ["eslint non ha prodotto JSON: " + (r.err || r.out).trim().slice(0, 300)] };
    }
    const details = [];
    let count = 0;
    for (const f of results) {
      for (const m of f.messages) {
        count++;
        if (details.length < 40) details.push(`${path.relative(ROOT, f.filePath)}:${m.line} ${m.ruleId ?? ""} — ${m.message}`);
      }
    }
    return { count, details };
  },
};

const deadcode = {
  id: "deadcode",
  title: "Codice morto",
  what: "Zero export, file, tipi e dipendenze inutilizzati (knip)",
  kind: "ratchet",
  run() {
    const r = bunx(["knip", "--reporter", "json", "--no-progress"]);
    let data;
    try {
      data = JSON.parse(r.out);
    } catch {
      return { count: 1, details: ["knip non ha prodotto JSON: " + (r.err || r.out).trim().slice(0, 300)] };
    }
    const details = [];
    let count = 0;
    const add = (label, items) => {
      for (const it of items ?? []) {
        count++;
        const name = typeof it === "string" ? it : it.name ?? it.symbol ?? JSON.stringify(it);
        if (details.length < 40) details.push(`${label}: ${name}`);
      }
    };
    for (const f of data.files ?? []) add("file inutilizzato", [typeof f === "string" ? f : f.name ?? f]);
    for (const issue of data.issues ?? []) {
      const file = issue.file ?? "";
      add("file inutilizzato (nessuno lo importa)", issue.files);
      add(`${file} dipendenza inutilizzata`, issue.dependencies);
      add(`${file} devDependency inutilizzata`, issue.devDependencies);
      add(`${file} dipendenza non dichiarata`, issue.unlisted);
      add(`${file} export inutilizzato`, issue.exports);
      add(`${file} tipo inutilizzato`, issue.types);
      add(`${file} membro di enum inutilizzato`, issue.enumMembers);
      add(`${file} duplicato`, issue.duplicates);
      add(`${file} binario non dichiarato`, issue.binaries);
      add(`${file} import non risolto`, issue.unresolved);
    }
    return { count, details };
  },
};

const depsMap = {
  id: "deps-map",
  title: "Grafo reale ↔ mappa",
  what: "Ogni import tra moduli è un arco permesso in map/MAP.yaml; niente cicli (dependency-cruiser)",
  kind: "ratchet",
  run() {
    const r = bunx(["depcruise", "src", "--config", ".dependency-cruiser.cjs", "--output-type", "json"]);
    let data;
    try {
      data = JSON.parse(r.out);
    } catch {
      return { count: 1, details: ["dependency-cruiser non ha prodotto JSON: " + (r.err || r.out).trim().slice(0, 300)] };
    }
    const viol = data.summary?.violations ?? [];
    const details = viol.slice(0, 40).map((v) => `${v.from} → ${v.to} (${v.rule?.name})`);
    return { count: viol.length, details, note: `${data.summary?.totalCruised ?? 0} file, ${data.summary?.totalDependenciesCruised ?? 0} archi` };
  },
};

const duplication = {
  id: "duplication",
  title: "Duplicazione",
  what: "Blocchi di codice duplicati (jscpd), in numero e percentuale",
  kind: "ratchet",
  run() {
    const outDir = path.join(OUT, "jscpd");
    rmSync(outDir, { recursive: true, force: true });
    const r = bunx(["jscpd", "src", "--config", ".jscpd.json", "--output", outDir, "--silent"]);
    const report = readJSON(path.join(outDir, "jscpd-report.json"));
    if (!report) return { count: 1, details: ["jscpd non ha prodotto il report: " + (r.err || r.out).trim().slice(0, 300)] };
    const dups = report.duplicates ?? [];
    const details = dups.slice(0, 20).map((d) => `${d.firstFile?.name}:${d.firstFile?.startLoc?.line} ≈ ${d.secondFile?.name}:${d.secondFile?.startLoc?.line} (${d.lines} righe)`);
    const p = report.statistics?.total?.percentage ?? 0;
    return { count: dups.length, details, note: `${p}% delle righe duplicate` };
  },
};

const forbidden = {
  id: "forbidden",
  title: "Pattern vietati",
  what: "Zero violazioni delle regole in security/semgrep/ (eval, SQL a stringhe, crypto in casa, TLS spento, env fuori da config, XSS, shell)",
  kind: "zero",
  run() {
    if (!which("semgrep")) return { count: 0, details: [], missing: "semgrep" };
    const r = run("semgrep", ["--config", "security/semgrep", "--json", "--quiet", "--metrics=off", "--disable-version-check", "src", "tests"]);
    let data;
    try {
      data = JSON.parse(r.out);
    } catch {
      return { count: 1, details: ["semgrep non ha prodotto JSON: " + (r.err || r.out).trim().slice(0, 300)] };
    }
    // Una violazione per (file, riga, regola): più pattern della stessa regola sulla stessa riga contano una volta.
    const seen = new Set();
    const res = (data.results ?? []).filter((x) => {
      const k = `${x.path}:${x.start?.line}:${x.check_id}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    const details = res.slice(0, 40).map((x) => `${x.path}:${x.start?.line} ${x.check_id?.split(".").pop()} — ${x.extra?.message}`);
    const errs = (data.errors ?? []).filter((e) => e.level === "error");
    if (errs.length) details.push(...errs.slice(0, 5).map((e) => `errore semgrep: ${e.message?.slice(0, 200)}`));
    return { count: res.length + errs.length, details };
  },
};

const secrets = {
  id: "secrets",
  title: "Segreti nel repo",
  what: "Zero segreti nei file e nella storia git (gitleaks)",
  kind: "zero",
  run() {
    if (!which("gitleaks")) return { count: 0, details: [], missing: "gitleaks" };
    const report = path.join(OUT, "gitleaks.json");
    rmSync(report, { force: true });
    const hasCommits = run("git", ["rev-parse", "--verify", "--quiet", "HEAD"]).code === 0;
    // `git` scansiona anche la storia dei commit; `dir` solo i file presenti (repo senza commit).
    const args = [hasCommits ? "git" : "dir", ".", "--redact", "--no-banner", "--exit-code", "0", "--report-format", "json", "--report-path", report];
    const r = run("gitleaks", args);
    if (r.code !== 0) return { count: 1, details: ["gitleaks è fallito: " + (r.err || r.out).trim().slice(0, 300)] };
    const data = readJSON(report, []) ?? [];
    const details = data.slice(0, 40).map((f) => `${f.File}:${f.StartLine} ${f.RuleID}${f.Commit ? ` (commit ${f.Commit.slice(0, 7)})` : ""}`);
    return { count: data.length, details };
  },
};

const audit = {
  id: "audit",
  title: "Vulnerabilità nelle dipendenze",
  what: "Zero vulnerabilità alte o critiche (bun audit)",
  kind: "zero",
  run() {
    // bun audit --json: { "<pacchetto>": [ { severity, title, url, vulnerable_versions }, ... ] }. Si conta per pacchetto.
    const r = run("bun", ["audit", "--json"]);
    let data;
    try {
      data = JSON.parse(r.out);
    } catch {
      return { count: 1, details: ["bun audit non ha prodotto JSON (rete?): " + (r.err || r.out).trim().slice(0, 300)] };
    }
    // bun esce con 1 per una vulnerabilità di qualunque gravità (--audit-level non cambia l'uscita): l'uscita da sola
    // non distingue un errore. Lo distingue la forma: un errore del registro non è un elenco di avvisi per pacchetto.
    const entries = data && typeof data === "object" && !Array.isArray(data) ? Object.entries(data) : null;
    if (!entries || entries.some(([, a]) => !Array.isArray(a)) || (r.code !== 0 && entries.length === 0)) {
      return { count: 1, details: ["audit non riuscito: " + (r.out || r.err).trim().slice(0, 300)] };
    }
    const RANK = { low: 1, moderate: 2, high: 3, critical: 4 };
    const v = { low: 0, moderate: 0, high: 0, critical: 0 };
    const details = [];
    for (const [name, advisories] of entries) {
      const worst = advisories.reduce((w, a) => ((RANK[a.severity] ?? 0) > (RANK[w?.severity] ?? 0) ? a : w), null);
      if (!worst || !(worst.severity in v)) continue;
      v[worst.severity]++;
      if (RANK[worst.severity] >= RANK.high && details.length < 40) details.push(`${name}: ${worst.severity} — ${worst.title} (${worst.url})`);
    }
    return { count: v.high + v.critical, details, note: `moderate: ${v.moderate}, low: ${v.low}` };
  },
};

// OWASP (Secure Coding with AI): "Check download counts, maintainer history, and creation date. Be wary of very new
// packages... Enforce a minimum package age." Contro i nomi inventati dal modello e poi registrati da qualcuno.
const MIN_PACKAGE_AGE_DAYS = 90;
const depsProvenance = {
  id: "deps-provenance",
  title: "Provenienza delle dipendenze",
  what: `Ogni pacchetto esiste nel registro da almeno ${MIN_PACKAGE_AGE_DAYS} giorni e dichiara un repository (contro i nomi inventati dal modello)`,
  kind: "zero",
  run() {
    const pkg = readJSON(path.join(ROOT, "package.json"), {});
    const all = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
    const cachePath = path.join(OUT, "provenance-cache.json");
    const cache = readJSON(cachePath, {}) ?? {};
    const details = [];
    let checked = 0;
    for (const name of Object.keys(all)) {
      let info = cache[name];
      if (!info || Date.now() - (info.checkedAt ?? 0) > 7 * 86400e3) {
        // bun info legge un campo per chiamata; un campo assente esce con errore.
        const created = run("bun", ["info", name, "time.created"]);
        if (created.code !== 0 || !created.out.trim()) {
          details.push(`"${name}": non trovato nel registro o rete assente (${(created.err || "").trim().split("\n")[0].slice(0, 120)})`);
          continue;
        }
        const repo = run("bun", ["info", name, "repository.url"]);
        info = { created: created.out.trim(), repository: repo.code === 0 && repo.out.trim() ? repo.out.trim() : null, checkedAt: Date.now() };
        cache[name] = info;
      }
      checked++;
      const ageDays = info.created ? Math.floor((Date.now() - Date.parse(info.created)) / 86400e3) : null;
      if (ageDays === null) details.push(`"${name}": data di creazione sconosciuta`);
      else if (ageDays < MIN_PACKAGE_AGE_DAYS) details.push(`"${name}": creato ${ageDays} giorni fa (minimo ${MIN_PACKAGE_AGE_DAYS}). Un pacchetto nuovissimo può essere un nome inventato e poi registrato da altri.`);
      if (!info.repository) details.push(`"${name}": nessun repository dichiarato`);
    }
    try {
      writeJSON(cachePath, cache);
    } catch {
      /* la cache è un'ottimizzazione */
    }
    return { count: details.length, details, note: `${checked} pacchetti verificati (cache 7 giorni)` };
  },
};

const tests = {
  id: "tests",
  title: "Test degli scenari",
  what: "Tutti i test passano (vitest)",
  kind: "zero",
  run() {
    const report = path.join(OUT, "vitest.json");
    rmSync(report, { force: true });
    const r = bunx(["vitest", "run", "--reporter", "json", "--outputFile", report]);
    const data = readJSON(report);
    if (!data) return { count: 1, details: ["vitest non ha prodotto il report: " + (r.err || r.out).trim().slice(0, 300)] };
    const details = [];
    for (const f of data.testResults ?? []) {
      for (const t of f.assertionResults ?? []) {
        if (t.status !== "passed") details.push(`${path.relative(ROOT, f.name)}: ${t.fullName} — ${t.status}`);
      }
      if (f.status === "failed" && (f.assertionResults ?? []).length === 0) details.push(`${path.relative(ROOT, f.name)}: il file non è stato eseguito (${(f.message ?? "").slice(0, 200)})`);
    }
    const failed = (data.numFailedTests ?? 0) + (data.numFailedTestSuites ?? 0);
    return { count: Math.max(failed, details.length), details: details.slice(0, 40), note: `${data.numPassedTests ?? 0} passati su ${data.numTotalTests ?? 0}` };
  },
};

export const steps = [configFlags, typecheck, lint, deadcode, depsMap, duplication, forbidden, secrets, audit, depsProvenance, tests];
