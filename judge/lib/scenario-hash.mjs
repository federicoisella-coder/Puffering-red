#!/usr/bin/env node
// Impronta di uno scenario. Uso: node judge/lib/scenario-hash.mjs S-001  → stampa la riga da mettere in testa al test.
// Il giudice scenario-sync confronta l'impronta nel test con quella attuale dello scenario: se lo scenario
// cambia, il test risulta "da rigenerare" finché /scenario non lo aggiorna. File protetto.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

export function scenarioBlocks(root = process.cwd()) {
  const text = readFileSync(path.join(root, "specs", "SCENARIOS.md"), "utf8");
  const out = {};
  for (const b of text.split(/^## /m).slice(1)) {
    const m = b.match(/^(S-\d+)\s*·\s*(.*)$/m);
    if (!m) continue;
    // Si considera solo il comportamento (le righe Dato/Quando/Allora), non titolo, stato o requisito:
    // cambiare lo stato non deve invalidare il test.
    const behaviour = b
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => /^(Dato|Quando|Allora|E |Ma )/i.test(l))
      .join("\n")
      .replace(/\s+/g, " ");
    out[m[1]] = { title: m[2].trim(), hash: createHash("sha256").update(behaviour).digest("hex").slice(0, 12) };
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  const id = process.argv[2];
  const all = scenarioBlocks();
  if (!id) {
    for (const [k, v] of Object.entries(all)) console.log(`${k} ${v.hash}  ${v.title}`);
    process.exit(0);
  }
  if (!all[id]) {
    console.error(`${id} non esiste in specs/SCENARIOS.md`);
    process.exit(1);
  }
  console.log(`// scenario: ${id} ${all[id].hash}`);
}
