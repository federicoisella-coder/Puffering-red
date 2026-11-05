// scenario: S-003 74f183133434
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app/index.js";
import { catalogOf, FOUR_PHOTOS } from "./catalogs.js";

describe("S-003 · Toccare una bottiglia apre la pergamena", () => {
  it("la pergamena mostra la versione web della foto e la sua didascalia, subito", () => {
    const opening = createApp(catalogOf(FOUR_PHOTOS)).open("molo");
    expect(opening?.scroll.image).toBe("/foto/molo.webp");
    expect(opening?.scroll.caption).toBe("Il molo al tramonto");
    expect(opening?.scroll.special).toBe(false);
    expect(opening?.delayMs).toBe(0);
  });

  it("una bottiglia che non esiste non apre niente", () => {
    expect(createApp(catalogOf(FOUR_PHOTOS)).open("nessuna")).toBeUndefined();
  });
});
