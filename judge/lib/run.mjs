// Orchestratore dei giudici. File protetto.
import { existsSync } from "node:fs";
import path from "node:path";
import { chainSteps } from "./chain-steps.mjs";
import { coreSteps, currentLocks } from "./core-steps.mjs";
import { supplySteps } from "./supply-steps.mjs";
import { renderMap } from "./map-render.mjs";
import { OUT, ROOT, readJSON, readMap, which, writeJSON } from "./util.mjs";
import { renderVerdict } from "./verdict.mjs";
import { steps as packSteps, tools as packTools } from "../packs/ts-strict.mjs";

const args = new Set(process.argv.slice(2));
const BASELINE = path.join(ROOT, "judge", "baseline.json");
const LOCKS = path.join(ROOT, "judge", "locks.json");

if (args.has("--tools")) {
  let missing = 0;
  for (const t of packTools) {
    const ok = which(t.bin);
    if (!ok) missing++;
    console.log(`${ok ? "✓" : "✗"} ${t.bin}${ok ? "" : `   → ${t.how}`}`);
  }
  console.log(`${existsSync(path.join(ROOT, "node_modules")) ? "✓" : "✗"} node_modules${existsSync(path.join(ROOT, "node_modules")) ? "" : "   → bun install --frozen-lockfile"}`);
  if (missing) console.log(`\n${missing} strumento/i mancante/i: i giudici corrispondenti risulteranno "mancanti" e il verdetto sarà bocciato.`);
  process.exit(0);
}

if (args.has("--list")) {
  const KIND = { zero: "deve essere 0", ratchet: "cricchetto: non può salire oltre la baseline", floor: "pavimento: non può scendere sotto la baseline", budget: "budget: non può superare il limite in map/MAP.yaml", info: "informativo" };
  console.log("| Giudice | Cosa controlla | Regola |");
  console.log("|---|---|---|");
  for (const s of [...coreSteps, ...chainSteps, ...supplySteps, ...packSteps]) console.log(`| ${s.title} | ${s.what} | ${KIND[s.kind] ?? s.kind} |`);
  process.exit(0);
}

if (args.has("--relock")) {
  writeJSON(LOCKS, currentLocks());
  console.log("Lucchetto aggiornato: le configurazioni attuali dei giudici sono riconosciute.");
  process.exit(0);
}

const allowMissing = process.env.JUDGE_ALLOW_MISSING === "1";
const map = readMap();
// baseline.json (versionato) tiene solo i conteggi di riferimento e cambia solo con --baseline.
// La storia delle esecuzioni sta in judge/out/history.json (ignorato da git): così i workspace paralleli non confliggono.
const HISTORY = path.join(OUT, "history.json");
const baseline = readJSON(BASELINE, { counts: {} });
baseline.counts ??= {};
delete baseline.history;
const history = readJSON(HISTORY, []);

const results = [];
const t0 = Date.now();
for (const step of [...coreSteps, ...chainSteps, ...supplySteps, ...packSteps]) {
  const started = Date.now();
  let r;
  try {
    r = step.run({ map, baseline });
  } catch (e) {
    r = { count: 1, details: [`il giudice è andato in errore: ${e?.message ?? e}`] };
  }
  const res = {
    id: step.id,
    title: step.title,
    what: step.what,
    kind: step.kind,
    count: r.count ?? 0,
    details: r.details ?? [],
    note: r.note ?? "",
    missing: r.missing ?? null,
    before: baseline.counts[step.id] ?? null,
    budget: step.kind === "budget" ? step.budget(map) : null,
    ms: Date.now() - started,
  };
  if (res.missing) res.status = allowMissing ? "skip" : "missing";
  else if (step.kind === "zero") res.status = res.count > 0 ? "fail" : "pass";
  else if (step.kind === "ratchet") res.status = res.before === null ? (res.count > 0 ? "fail" : "pass") : res.count > res.before ? "fail" : "pass";
  else if (step.kind === "floor") res.status = res.before === null ? "pass" : res.count < res.before ? "fail" : "pass";
  else if (step.kind === "budget") res.status = res.count > res.budget ? "fail" : "pass";
  else res.status = "pass";
  results.push(res);
  const mark = { pass: "✓", fail: "✗", missing: "?", skip: "–" }[res.status];
  console.log(`${mark} ${res.title}${res.count || res.before !== null ? ` (${res.count}${res.before !== null ? ` / prima ${res.before}` : ""}${res.budget ? ` / budget ${res.budget}` : ""})` : ""}${res.missing ? `  [mancante: ${res.missing}]` : ""}`);
}

// Baseline: solo la persona. Verso il basso di default, anche verso l'alto con --force.
if (args.has("--baseline")) {
  const force = args.has("--force");
  let changed = 0;
  for (const r of results) {
    if (r.kind !== "ratchet" && r.kind !== "budget" && r.kind !== "floor") continue;
    const prev = baseline.counts[r.id];
    const improves = r.kind === "floor" ? r.count > prev : r.count < prev;
    if (prev === undefined || improves || force) {
      if (prev !== r.count) changed++;
      baseline.counts[r.id] = r.count;
    }
  }
  writeJSON(BASELINE, baseline);
  console.log(`Baseline aggiornata (${changed} valori${force ? ", con --force" : ", solo in meglio"}).`);
}

// Storia locale delle esecuzioni, una voce al giorno, per il trend nel verdetto.
{
  const today = new Date().toISOString().slice(0, 10);
  const entry = { date: today, counts: Object.fromEntries(results.map((r) => [r.id, r.count])) };
  const last = history.at(-1);
  if (!last || last.date !== today) history.push(entry);
  else history[history.length - 1] = entry;
  writeJSON(HISTORY, history.slice(-52));
}

renderMap(map);
writeJSON(path.join(OUT, "results.json"), results);
const { verdict, failed } = renderVerdict(results, { map, history, ms: Date.now() - t0 });
console.log(`\n${verdict}`);
process.exit(failed ? 1 : 0);
