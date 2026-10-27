// Scrive VERDICT.md: il verdetto in italiano, per chi non legge codice. File protetto.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ROOT, git, gitBase, readJSON } from "./util.mjs";

const STATUS = { pass: "✅ ok", fail: "❌ bocciato", missing: "⚠️ mancante", skip: "➖ saltato" };

function fmtBefore(r) {
  if (r.kind === "budget") return `budget ${r.budget === Infinity ? "—" : r.budget}`;
  if (r.before === null) return "—";
  return String(r.before);
}

function trend(r) {
  if (r.before === null || r.kind === "zero") return "";
  const d = r.count - r.before;
  if (d === 0) return "=";
  return d > 0 ? `▲ +${d}` : `▼ ${d}`;
}

function mapDelta(base) {
  if (!base) return "(nessun branch di base: niente confronto)";
  // Confronta la base con l'albero di lavoro, così il delta si vede anche prima del commit.
  const diff = git(["diff", base, "--", "map/MAP.yaml"]);
  if (!diff.trim()) return "Nessun delta della mappa rispetto a `" + base + "`.";
  const lines = diff.split("\n").filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l));
  const added = lines.filter((l) => l.startsWith("+")).map((l) => "  " + l);
  const removed = lines.filter((l) => l.startsWith("-")).map((l) => "  " + l);
  return ["```diff", ...removed, ...added, "```"].join("\n");
}

function depsDelta(base) {
  if (!base) return "";
  const beforeRaw = git(["show", `${base}:package.json`]);
  if (!beforeRaw) return "";
  let before;
  try {
    before = JSON.parse(beforeRaw);
  } catch {
    return "";
  }
  const now = readJSON(path.join(ROOT, "package.json"), {});
  const all = (p) => ({ ...(p.dependencies ?? {}), ...(p.devDependencies ?? {}) });
  const a = all(before);
  const b = all(now);
  const added = Object.keys(b).filter((k) => !(k in a));
  const removed = Object.keys(a).filter((k) => !(k in b));
  if (!added.length && !removed.length) return "Nessuna dipendenza aggiunta o rimossa rispetto a `" + base + "`.";
  const out = [];
  if (added.length) out.push(`Aggiunte: ${added.map((k) => `\`${k}\``).join(", ")} — ciascuna deve avere la sua riga in DEPENDENCIES.md e passare l'audit.`);
  if (removed.length) out.push(`Rimosse: ${removed.map((k) => `\`${k}\``).join(", ")}.`);
  return out.join("\n");
}

function questionsIn(file) {
  const p = path.join(ROOT, "intent", file);
  if (!existsSync(p)) return [];
  const text = readFileSync(p, "utf8");
  const sec = text.split(/^## /m).find((s) => /^Domande aperte/i.test(s));
  if (!sec) return [];
  return sec
    .split("\n")
    .slice(1)
    .map((l) => l.trim())
    .filter((l) => l && !/^\(nessuna\)/i.test(l) && !/^<domanda>/.test(l))
    // In CHANGE.md una domanda con "Risposta:" compilata è chiusa.
    .filter((l) => !/—\s*Risposta:\s*\S/.test(l))
    .map((l) => l.replace(/^[-*]\s*/, "").replace(/\s*—\s*Risposta:\s*$/, "") + (file === "CHANGE.md" ? " (intent/CHANGE.md)" : ""));
}

function openQuestions() {
  return [...questionsIn("STATE.md"), ...questionsIn("CHANGE.md")];
}

export function renderVerdict(results, { map, history, ms }) {
  const failed = results.filter((r) => r.status === "fail" || r.status === "missing");
  const base = gitBase();
  const branch = git(["rev-parse", "--abbrev-ref", "HEAD"]).trim() || (git(["symbolic-ref", "--short", "HEAD"]).trim() ? `${git(["symbolic-ref", "--short", "HEAD"]).trim()} (nessun commit)` : "(nessun repo git)");
  const date = new Date().toLocaleString("it-IT", { dateStyle: "medium", timeStyle: "short" });
  const questions = openQuestions();

  const lines = [];
  lines.push(`# Verdetto · ${date} · branch \`${branch}\``);
  lines.push("");
  const headline = failed.length === 0 ? "## ✅ PROMOSSO" : `## ❌ BOCCIATO · ${failed.length} giudic${failed.length === 1 ? "e" : "i"} su ${results.length}`;
  lines.push(headline + (questions.length ? ` · ${questions.length} domand${questions.length === 1 ? "a" : "e"} apert${questions.length === 1 ? "a" : "e"}` : ""));
  lines.push("");
  lines.push("| Giudice | Cosa controlla | Esito | Adesso | Prima / budget | Trend |");
  lines.push("|---|---|---|---:|---:|:--:|");
  for (const r of results) {
    const now = r.status === "missing" ? "—" : String(r.count);
    lines.push(`| ${r.title} | ${r.what} | ${STATUS[r.status]} | ${now} | ${fmtBefore(r)} | ${trend(r)} |`);
  }
  lines.push("");
  lines.push("Legenda: *zero* = deve essere 0 · *cricchetto* = non può salire oltre la baseline · *pavimento* = non può scendere sotto la baseline · *budget* = non può superare il limite in `map/MAP.yaml`.");
  lines.push("");

  if (failed.length) {
    lines.push("## Perché è bocciato");
    lines.push("");
    for (const r of failed) {
      lines.push(`### ${r.title} · ${STATUS[r.status]}`);
      if (r.status === "missing") {
        lines.push(`Lo strumento \`${r.missing}\` non è installato: questo non è un verdetto, è un buco. Installalo (\`./judge/judge.sh --tools\`) e rilancia.`);
      } else if (r.kind === "ratchet") {
        if (r.before === null) lines.push(`${r.count} violazion${r.count === 1 ? "e" : "i"} e nessuna baseline registrata. Su un progetto nuovo si corregge; su un progetto esistente la persona registra lo stato di partenza con \`--baseline\` e il cricchetto lavora da lì.`);
        else lines.push(`Il conteggio è salito da ${r.before} a ${r.count}. Il cricchetto non permette di peggiorare: o si corregge, o la persona decide di accettare (\`--baseline --force\`).`);
      } else if (r.kind === "floor") {
        lines.push(`Il conteggio è sceso da ${r.before} a ${r.count}. Un test cancellato o disattivato non è una pulizia, è una decisione: se è voluta, la persona la registra con \`--baseline --force\`.`);
      } else if (r.kind === "budget") {
        lines.push(`${r.count} supera il budget di ${r.budget}. O si riduce, o la persona alza il budget in \`map/MAP.yaml\` con una riga di motivazione.`);
      } else {
        lines.push(`${r.count} violazion${r.count === 1 ? "e" : "i"}.`);
      }
      if (r.note) lines.push(`_${r.note}_`);
      if (r.details.length) {
        lines.push("");
        lines.push("```");
        lines.push(...r.details);
        if (r.count > r.details.length && r.kind !== "budget") lines.push(`… e altri ${r.count - r.details.length}`);
        lines.push("```");
      }
      lines.push("");
    }
  }

  const notes = results.filter((r) => r.status === "pass" && r.note);
  if (notes.length) {
    lines.push("## Note dei giudici promossi");
    lines.push("");
    for (const r of notes) lines.push(`- **${r.title}**: ${r.note}`);
    lines.push("");
  }

  lines.push("## Mappa · delta");
  lines.push("");
  lines.push(mapDelta(base));
  lines.push("");
  const dd = depsDelta(base);
  if (dd) {
    lines.push("## Dipendenze · delta");
    lines.push("");
    lines.push(dd);
    lines.push("");
  }

  const loc = results.find((r) => r.id === "size-loc");
  if (loc) {
    const hist = (history ?? []).slice(-8).map((h) => `${h.date}: ${h.counts?.["size-loc"] ?? "—"}`);
    lines.push("## Dimensione");
    lines.push("");
    lines.push(`${loc.count} righe in \`src/\` su un budget di ${loc.budget === Infinity ? "—" : loc.budget}.` + (hist.length > 1 ? ` Storia: ${hist.join(" · ")}` : ""));
    lines.push("");
  }

  lines.push("## Domande aperte");
  lines.push("");
  if (questions.length) for (const q of questions) lines.push(`- ${q}`);
  else lines.push("(nessuna in `intent/STATE.md`)");
  lines.push("");
  lines.push(`_${results.length} giudici in ${(ms / 1000).toFixed(1)} s. Esecuzione: \`./judge/judge.sh\`. Mappa leggibile: \`map/MAP.md\`._`);

  const verdict = lines.join("\n") + "\n";
  writeFileSync(path.join(ROOT, "VERDICT.md"), verdict);
  return { verdict: headline.replace(/^## /, "") + " → VERDICT.md", failed: failed.length > 0 };
}
