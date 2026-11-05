// scenario: S-007 b89a3d750da8
import { describe, expect, it } from "vitest";
import { planPhotos } from "../src/photos/index.js";
import { catalogOf } from "./catalogs.js";

describe("S-007 · Ogni foto pubblicata è una conversione", () => {
  it("una sola conversione per foto, verso la cartella pubblicata, in formato web, al massimo 1600 pixel", () => {
    const catalog = catalogOf([
      { foto: "molo.jpg", didascalia: "Il molo", pesce_palla: true },
      { foto: "barca.webp", didascalia: "La barca" },
    ]);
    const { jobs } = planPhotos(catalog, new Set(["molo.jpg", "barca.webp"]));
    expect(jobs).toEqual([
      { source: "foto/molo.jpg", output: "foto/molo.webp", maxSide: 1600 },
      { source: "foto/barca.webp", output: "foto/barca.webp", maxSide: 1600 },
    ]);
  });
});
