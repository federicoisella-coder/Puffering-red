// scenario: S-002 0e5a0e953645
import { describe, expect, it } from "vitest";
import { createBottles } from "../src/scene/index.js";
import { catalogOf, FOUR_PHOTOS } from "./catalogs.js";

describe("S-002 · Una bottiglia per ogni foto", () => {
  it("4 foto, una pesce palla: 4 bottiglie, 3 di vetro e 1 pesce palla, nell'ordine del catalogo", () => {
    const bottles = createBottles(catalogOf(FOUR_PHOTOS));
    expect(bottles.map((b) => b.id)).toEqual(["molo", "barca", "faro", "onde"]);
    expect(bottles.map((b) => b.kind)).toEqual(["photo", "photo", "pufferfish", "photo"]);
  });

  it("le bottiglie di vetro non sono tutte dello stesso colore", () => {
    const glasses = createBottles(catalogOf(FOUR_PHOTOS)).flatMap((b) => (b.kind === "photo" ? [b.glass] : []));
    expect(glasses).toHaveLength(3);
    expect(new Set(glasses).size).toBeGreaterThan(1);
  });

  it("togliendo una foto dal catalogo c'è una bottiglia in meno", () => {
    const fewer = FOUR_PHOTOS.filter((r) => r.foto !== "barca.jpg");
    expect(createBottles(catalogOf(fewer))).toHaveLength(FOUR_PHOTOS.length - 1);
  });
});
