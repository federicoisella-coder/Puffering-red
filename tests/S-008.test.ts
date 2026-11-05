// scenario: S-008 4fc16f3f5cfb
import { describe, expect, it } from "vitest";
import { checkWeights } from "../src/build/index.js";

describe("S-008 · Il peso del sito resta sotto controllo", () => {
  it("una foto da 350 KB viene segnalata (limite 300 KB)", () => {
    const problems = checkWeights([{ path: "foto/molo.webp", bytes: 350_000 }]);
    expect(problems).toEqual(["foto/molo.webp: 350 KB, il limite per una foto è 300 KB"]);
  });

  it("scena e codice da 520 KB in tutto superano il limite di 500 KB", () => {
    const problems = checkWeights([
      { path: "index.html", bytes: 20_000 },
      { path: "assets/scena.png", bytes: 300_000 },
      { path: "assets/main.js", bytes: 200_000 },
    ]);
    expect(problems).toEqual(["scena e codice: 520 KB in tutto, il limite è 500 KB"]);
  });

  it("foto da 280 KB e scena con il codice da 400 KB: niente da segnalare", () => {
    const files = [
      { path: "foto/molo.webp", bytes: 280_000 },
      { path: "foto/barca.webp", bytes: 280_000 },
      { path: "assets/main.js", bytes: 400_000 },
    ];
    expect(checkWeights(files)).toEqual([]);
  });
});
