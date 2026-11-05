// scenario: S-004 7b5724ab9789
import { describe, expect, it } from "vitest";
import { CatalogError, parseCatalog } from "../src/catalog/index.js";
import { FOUR_PHOTOS, yamlOf } from "./catalogs.js";

function problemsOf(text: string): readonly string[] {
  try {
    parseCatalog(text);
  } catch (e) {
    if (e instanceof CatalogError) return e.problems;
    throw e;
  }
  return [];
}

describe("S-004 · Un catalogo sbagliato ferma la pubblicazione", () => {
  it("una didascalia vuota: dice quale bottiglia e perché", () => {
    const text = yamlOf([{ foto: "molo.jpg", didascalia: "  ", pesce_palla: true }]);
    expect(problemsOf(text)).toEqual(["bottiglia 1, didascalia: la didascalia è vuota"]);
  });

  it("due pesci palla: nomina le due bottiglie", () => {
    const rows = FOUR_PHOTOS.map((r) => ({ foto: r.foto, didascalia: r.didascalia, pesce_palla: r.foto === "barca.jpg" || r.foto === "faro.png" }));
    expect(problemsOf(yamlOf(rows))).toEqual(["un solo pesce palla: ora sono 2 (bottiglie 2, 3)"]);
  });

  it("nessun pesce palla: lo dice", () => {
    const rows = FOUR_PHOTOS.map((r) => ({ foto: r.foto, didascalia: r.didascalia }));
    expect(problemsOf(yamlOf(rows))).toEqual(["manca il pesce palla: scrivi 'pesce_palla: true' su una bottiglia"]);
  });

  it("due foto con lo stesso nome: nomina le due bottiglie", () => {
    const rows = [...FOUR_PHOTOS, { foto: "MOLO.png", didascalia: "Ancora il molo" }];
    expect(problemsOf(yamlOf(rows))).toEqual(['bottiglie 1 e 5: due foto con lo stesso nome "molo", cambiane uno']);
  });

  it("un nome di file con una cartella dentro: dice quale bottiglia", () => {
    const text = yamlOf([{ foto: "../segreti/molo.jpg", didascalia: "Il molo", pesce_palla: true }]);
    const problems = problemsOf(text);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^bottiglia 1, foto: solo il nome del file/);
  });

  it("un file che non è YAML valido: lo dice", () => {
    expect(problemsOf("bottiglie:\n  - foto: [molo.jpg\n")[0]).toMatch(/^il file non è YAML valido/);
  });

  it("un catalogo corretto: le bottiglie nell'ordine del file", () => {
    expect(parseCatalog(yamlOf(FOUR_PHOTOS)).map((e) => e.photo)).toEqual(FOUR_PHOTOS.map((r) => r.foto));
  });

  it("un catalogo senza bottiglie è valido: il mare resta vuoto", () => {
    expect(parseCatalog(yamlOf([]))).toEqual([]);
  });
});
