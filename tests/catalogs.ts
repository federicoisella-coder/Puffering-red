// Test helper: builds catalogo.yaml texts and parsed catalogs the way the person writes them.
import { parseCatalog, type Catalog } from "../src/catalog/index.js";

interface Row {
  readonly foto: string;
  readonly didascalia: string;
  readonly pesce_palla?: boolean;
}

export function yamlOf(rows: readonly Row[]): string {
  if (rows.length === 0) return "bottiglie: []\n";
  const lines = rows.flatMap((r) => [
    `  - foto: ${r.foto}`,
    `    didascalia: "${r.didascalia}"`,
    ...(r.pesce_palla === undefined ? [] : [`    pesce_palla: ${String(r.pesce_palla)}`]),
  ]);
  return ["bottiglie:", ...lines, ""].join("\n");
}

export function catalogOf(rows: readonly Row[]): Catalog {
  return parseCatalog(yamlOf(rows));
}

export const FOUR_PHOTOS: readonly Row[] = [
  { foto: "molo.jpg", didascalia: "Il molo al tramonto" },
  { foto: "barca.jpg", didascalia: "Una barca rossa" },
  { foto: "faro.png", didascalia: "Il faro", pesce_palla: true },
  { foto: "onde.webp", didascalia: "Onde di agosto" },
];
