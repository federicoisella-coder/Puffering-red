#!/usr/bin/env node
// Analisi d'impatto meccanica. Uso: node judge/lib/impact.mjs <file-o-simbolo> [...altri]
// Per un file: chi lo importa (diretto e transitivo), via dependency-cruiser.
// Per un simbolo: dove compare, via ricerca testuale a parola intera in src/ e tests/.
// L'elenco lo produce lo strumento; il modello lo commenta. File protetto.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { ROOT, readMap, rel, run, walk } from "./util.mjs";

const targets = process.argv.slice(2);
if (!targets.length) {
  console.error("Uso: node judge/lib/impact.mjs <percorso-file | nome-simbolo> [...]");
  process.exit(1);
}

const map = readMap();
const moduleOf = (p) => (p.startsWith("tests/") ? "tests" : (p.match(/^src\/([^/]+)\//)?.[1] ?? "(fuori dalla mappa)"));

let graph = null;
function loadGraph() {
  if (graph) return graph;
  const r = run("bunx", ["--no-install", "depcruise", "src", "tests", "--config", ".dependency-cruiser.cjs", "--output-type", "json"]);
  try {
    graph = JSON.parse(r.out).modules ?? [];
  } catch {
    graph = [];
  }
  return graph;
}

function importersOf(file) {
  const mods = loadGraph();
  const direct = new Set();
  for (const m of mods) for (const d of m.dependencies ?? []) if (d.resolved === file) direct.add(m.source);
  const all = new Set(direct);
  const queue = [...direct];
  while (queue.length) {
    const cur = queue.shift();
    for (const m of mods) for (const d of m.dependencies ?? []) if (d.resolved === cur && !all.has(m.source)) { all.add(m.source); queue.push(m.source); }
  }
  return { direct: [...direct].sort(), transitive: [...all].filter((x) => !direct.has(x)).sort() };
}

function occurrences(symbol) {
  const re = new RegExp(`\\b${symbol.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
  const files = [...walk(path.join(ROOT, "src")), ...walk(path.join(ROOT, "tests"))].filter((p) => /\.(ts|tsx|js|mjs|cjs)$/.test(p));
  const hits = [];
  for (const f of files) {
    readFileSync(f, "utf8").split("\n").forEach((l, i) => {
      if (re.test(l)) hits.push({ file: rel(f), line: i + 1, text: l.trim().slice(0, 120) });
    });
  }
  return hits;
}

function group(files) {
  const byMod = {};
  for (const f of files) (byMod[moduleOf(f)] ??= []).push(f);
  return byMod;
}

for (const t of targets) {
  console.log(`\n=== ${t} ===`);
  const asFile = existsSync(path.join(ROOT, t)) ? rel(path.resolve(ROOT, t)) : null;
  if (asFile) {
    const mod = moduleOf(asFile);
    console.log(`File del modulo "${mod}"${map.modules[mod] ? ` — ${map.modules[mod].purpose}` : ""}`);
    const { direct, transitive } = importersOf(asFile);
    console.log(`\nImportato direttamente da (${direct.length}):`);
    for (const [m, fs] of Object.entries(group(direct))) { console.log(`  [${m}]`); for (const f of fs) console.log(`    ${f}`); }
    if (!direct.length) console.log("  (nessuno: o è un punto di ingresso, o è morto)");
    console.log(`\nA cascata, transitivamente (${transitive.length}):`);
    for (const [m, fs] of Object.entries(group(transitive))) { console.log(`  [${m}]`); for (const f of fs) console.log(`    ${f}`); }
    if (!transitive.length) console.log("  (nessuno)");
    const touchedMods = new Set([...direct, ...transitive].map(moduleOf));
    if (touchedMods.size) console.log(`\nModuli della mappa coinvolti: ${[...touchedMods].join(", ")}`);
  } else {
    const hits = occurrences(t);
    console.log(`Simbolo: ${hits.length} occorrenze in ${new Set(hits.map((h) => h.file)).size} file`);
    const byMod = {};
    for (const h of hits) (byMod[moduleOf(h.file)] ??= []).push(h);
    for (const [m, hs] of Object.entries(byMod)) {
      console.log(`  [${m}]`);
      for (const h of hs.slice(0, 50)) console.log(`    ${h.file}:${h.line}  ${h.text}`);
      if (hs.length > 50) console.log(`    … e altre ${hs.length - 50}`);
    }
    if (!hits.length) console.log("  (nessuna occorrenza: controlla il nome, o il simbolo non esiste ancora)");
  }
}
console.log("\nQuesto elenco è prodotto dagli strumenti. Il modello lo commenta, non lo sostituisce.");
