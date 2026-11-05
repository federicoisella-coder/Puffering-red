// Module "build": the publishing command (`bun run smoke`). It validates catalogo.yaml, checks that every photo is
// in foto/ and writes the validated catalog for the page; conversion (sharp) and bundling (Vite) come in Phase 1.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { CatalogError, parseCatalog } from "../catalog/index.js";
import { ORIGINALS_DIR, planPhotos } from "../photos/index.js";

const CATALOG_FILE = "catalogo.yaml";
const PAGE_DIR = "public";
const PAGE_CATALOG = `${PAGE_DIR}/catalogo.json`;

function report(problems: readonly string[]): void {
  console.error(`Pubblicazione fermata. Da correggere in ${CATALOG_FILE} o in ${ORIGINALS_DIR}/:`);
  for (const p of problems) console.error(`  - ${p}`);
}

function main(): number {
  try {
    const catalog = parseCatalog(readFileSync(CATALOG_FILE, "utf8"));
    const available = new Set(existsSync(ORIGINALS_DIR) ? readdirSync(ORIGINALS_DIR) : []);
    const { missing } = planPhotos(catalog, available);
    if (missing.length > 0) {
      report(missing.map((photo) => `foto mancante in ${ORIGINALS_DIR}/: ${photo}`));
      return 1;
    }
    mkdirSync(PAGE_DIR, { recursive: true });
    writeFileSync(PAGE_CATALOG, JSON.stringify(catalog));
    const puffer = catalog.find((e) => e.pufferfish);
    const pufferNote = puffer === undefined ? "" : `, pesce palla: ${puffer.id}`;
    process.stdout.write(`Catalogo valido: ${catalog.length} bottiglie${pufferNote}.\n`);
    return 0;
  } catch (e) {
    if (!(e instanceof CatalogError)) throw e;
    report(e.problems);
    return 1;
  }
}

process.exitCode = main();
