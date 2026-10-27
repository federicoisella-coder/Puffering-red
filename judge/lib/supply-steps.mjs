// Giudici della filiera e del contratto con l'ambiente: leggono file, non interrogano strumenti.
// OWASP: Software Supply Chain Security, NPM Security, Secrets Management, Secure Coding with AI. File protetto.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { ROOT, readJSON, walk } from "./util.mjs";

const REGISTRY = "https://registry.npmjs.org/";

function lockPackages() {
  const lock = readJSON(path.join(ROOT, "package-lock.json"), null);
  if (!lock) return null;
  return Object.entries(lock.packages ?? {}).filter(([k]) => k !== "");
}

// ───────────────────────────── lockfile-registry ─────────────────────────────
const lockfileRegistry = {
  id: "lockfile-registry",
  title: "Lockfile dal registro",
  what: "Ogni pacchetto nel lockfile viene dal registro npm (https://registry.npmjs.org) e ha un'impronta di integrità; niente tarball o git arbitrari",
  kind: "zero",
  run() {
    const pk = lockPackages();
    if (!pk) return { count: 1, details: ["package-lock.json manca: le versioni non sono inchiodate (npm install lo crea; si committa)"] };
    const details = [];
    for (const [name, v] of pk) {
      if (v.link) continue;
      if (!v.resolved) {
        details.push(`${name}: senza "resolved"`);
        continue;
      }
      if (!v.resolved.startsWith(REGISTRY)) details.push(`${name}: viene da ${v.resolved} invece che dal registro npm`);
      if (!v.integrity) details.push(`${name}: senza "integrity" (nessuna verifica del contenuto scaricato)`);
    }
    return { count: details.length, details: details.slice(0, 40), note: `${pk.length} pacchetti nel lockfile` };
  },
};

// ───────────────────────────── install-scripts ─────────────────────────────
// .npmrc ha ignore-scripts=true, quindi gli script non girano. Ma ogni pacchetto che VORREBBE eseguirne uno
// deve essere riconosciuto dalla persona in DEPENDENCIES.md: è un inventario, non un divieto.
function acknowledgedInstallScripts() {
  const p = path.join(ROOT, "DEPENDENCIES.md");
  if (!existsSync(p)) return new Set();
  const text = readFileSync(p, "utf8");
  const section = text.split(/^## /m).find((s) => /^Script di installazione/i.test(s)) ?? "";
  const names = new Set();
  for (const m of section.matchAll(/`([^`]+)`/g)) names.add(m[1].trim());
  for (const line of section.split("\n")) {
    const cell = line.match(/^\|\s*([^|]+?)\s*\|/);
    if (cell && !/^-+$/.test(cell[1]) && cell[1] !== "Pacchetto") names.add(cell[1].replace(/`/g, "").trim());
  }
  return names;
}

const installScripts = {
  id: "install-scripts",
  title: "Script di installazione",
  what: "Ogni pacchetto (anche transitivo) con preinstall/postinstall è riconosciuto in DEPENDENCIES.md; .npmrc li tiene spenti",
  kind: "zero",
  run() {
    const pk = lockPackages();
    if (!pk) return { count: 0, details: [], note: "nessun lockfile" };
    const ack = acknowledgedInstallScripts();
    const wanting = pk.filter(([, v]) => v.hasInstallScript).map(([k]) => k.replace(/^.*node_modules\//, ""));
    const details = [];
    for (const name of new Set(wanting)) if (!ack.has(name)) details.push(`"${name}" ha uno script di installazione e non è riconosciuto nella sezione "Script di installazione" di DEPENDENCIES.md`);
    const npmrc = path.join(ROOT, ".npmrc");
    if (!existsSync(npmrc) || !/^\s*ignore-scripts\s*=\s*true/m.test(readFileSync(npmrc, "utf8"))) details.push(".npmrc senza ignore-scripts=true: gli script di installazione girerebbero");
    return { count: details.length, details, note: `${new Set(wanting).size} pacchetti con script di installazione, tutti spenti` };
  },
};

// ───────────────────────────── env-contract ─────────────────────────────
const envContract = {
  id: "env-contract",
  title: "Contratto dell'ambiente",
  what: "Le chiavi dello schema zod in src/config coincidono con quelle di .env.example (né più né meno)",
  kind: "zero",
  run() {
    const dir = path.join(ROOT, "src", "config");
    const example = path.join(ROOT, ".env.example");
    if (!existsSync(dir)) return { count: 0, details: [], note: "nessun modulo config" };
    const files = walk(dir, (f) => /\.(ts|js|mjs)$/.test(f));
    const schemaKeys = new Set();
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      // chiavi di z.object({ KEY: ... }) scritte in MAIUSCOLO_CON_UNDERSCORE
      for (const m of text.matchAll(/^\s+([A-Z][A-Z0-9_]*)\s*:/gm)) schemaKeys.add(m[1]);
    }
    const exampleKeys = new Set();
    if (existsSync(example)) {
      for (const line of readFileSync(example, "utf8").split("\n")) {
        const m = line.match(/^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=/);
        if (m) exampleKeys.add(m[1]);
      }
    }
    const details = [];
    if (!existsSync(example)) details.push(".env.example manca: le chiavi dell'ambiente vanno documentate (senza valori)");
    for (const k of schemaKeys) if (!exampleKeys.has(k)) details.push(`${k} è nello schema ma non in .env.example`);
    for (const k of exampleKeys) if (!schemaKeys.has(k)) details.push(`${k} è in .env.example ma non nello schema di src/config (o non viene validata)`);
    return { count: details.length, details, note: `${schemaKeys.size} chiavi nello schema, ${exampleKeys.size} in .env.example` };
  },
};


// ───────────────────────────── deps-transitive ─────────────────────────────
const depsTransitive = {
  id: "deps-transitive",
  title: "Pacchetti installati in totale",
  what: "Il numero di pacchetti nel lockfile (anche transitivi) non sale oltre la baseline: è la vera superficie della filiera",
  kind: "ratchet",
  run() {
    const pk = lockPackages();
    if (!pk) return { count: 0, details: [], note: "nessun lockfile" };
    const direct = Object.keys({ ...(readJSON(path.join(ROOT, "package.json"), {}).dependencies ?? {}), ...(readJSON(path.join(ROOT, "package.json"), {}).devDependencies ?? {}) }).length;
    return { count: pk.length, details: [], note: `${pk.length} pacchetti per ${direct} dichiarati` };
  },
};

export const supplySteps = [lockfileRegistry, installScripts, envContract, depsTransitive];
