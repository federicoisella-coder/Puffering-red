// scenario: S-009 ad2663a0ee84
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app/index.js";
import { catalogOf, FOUR_PHOTOS } from "./catalogs.js";

describe("S-009 · Statistiche senza dati personali", () => {
  it("aprendo la bottiglia molo, GoatCounter riceve solo l'evento bottiglia/molo", () => {
    const opening = createApp(catalogOf(FOUR_PHOTOS)).open("molo");
    expect(opening?.event).toStrictEqual({ path: "bottiglia/molo", title: "Bottiglia aperta", event: true });
  });
});
