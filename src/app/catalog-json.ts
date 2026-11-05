// Module "app": the page reads public/catalogo.json, written by the publication from the validated catalogo.yaml.
// Anything that does not have the expected shape is left out rather than trusted.
import type { Catalog, CatalogEntry } from "../catalog/index.js";

function isEntry(x: unknown): x is CatalogEntry {
  return (
    typeof x === "object" &&
    x !== null &&
    "id" in x &&
    typeof x.id === "string" &&
    "photo" in x &&
    typeof x.photo === "string" &&
    "webPhoto" in x &&
    typeof x.webPhoto === "string" &&
    "caption" in x &&
    typeof x.caption === "string" &&
    "pufferfish" in x &&
    typeof x.pufferfish === "boolean"
  );
}

export function toCatalog(data: unknown): Catalog {
  const list: unknown[] = Array.isArray(data) ? data : [];
  return list.filter(isEntry);
}
