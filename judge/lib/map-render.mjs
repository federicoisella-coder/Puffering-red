// Rigenera map/MAP.md (la mappa leggibile) da map/MAP.yaml. Mai editata a mano. File protetto.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./util.mjs";

export function renderMap(map) {
  const mods = Object.entries(map.modules ?? {});
  const lines = [];
  lines.push("# Mappa dei moduli");
  lines.push("");
  lines.push("> Generata dai giudici da `map/MAP.yaml`. Per cambiarla, cambia il sorgente.");
  lines.push("");
  lines.push("```mermaid");
  lines.push("graph LR");
  for (const [name, m] of mods) {
    let purpose = (m.purpose ?? "").replace(/"/g, "'");
    if (purpose.length > 60) purpose = purpose.slice(0, 60).replace(/\s+\S*$/, "") + "…";
    lines.push(`  ${name}["<b>${name}</b><br/>${purpose}"]`);
  }
  for (const [name, m] of mods) for (const d of m.allowed_deps ?? []) lines.push(`  ${name} --> ${d}`);
  lines.push("```");
  lines.push("");
  lines.push("| Modulo | A cosa serve | Cosa offre | Può usare | Giustificato da | Espone |");
  lines.push("|---|---|---|---|---|---|");
  for (const [name, m] of mods) {
    const deps = (m.allowed_deps ?? []).join(", ") || "—";
    const reason = (Array.isArray(m.reason) ? m.reason : [m.reason]).filter(Boolean).join(", ") || "—";
    const exposes = (m.exposes ?? []).join("; ") || "—";
    lines.push(`| \`${name}\` | ${m.purpose ?? ""} | ${m.surface ?? ""} | ${deps} | ${reason} | ${exposes} |`);
  }
  lines.push("");
  const b = map.budgets ?? {};
  lines.push(`Budget: ${b.src_loc ?? "—"} righe in \`src/\` · ${b.runtime_dependencies ?? "—"} dipendenze runtime · ${b.dev_dependencies ?? "—"} di sviluppo.`);
  writeFileSync(path.join(ROOT, "map", "MAP.md"), lines.join("\n") + "\n");
}
