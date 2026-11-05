// scenario: S-005 1e1eaa3c7c56
import { describe, expect, it } from "vitest";
import { planPhotos } from "../src/photos/index.js";
import { catalogOf, FOUR_PHOTOS } from "./catalogs.js";

describe("S-005 · Una foto mancante ferma la pubblicazione", () => {
  it("il catalogo cita barca.jpg ma foto/ non la contiene: la segnala come mancante", () => {
    const present = new Set(FOUR_PHOTOS.map((r) => r.foto).filter((f) => f !== "barca.jpg"));
    expect(planPhotos(catalogOf(FOUR_PHOTOS), present).missing).toEqual(["barca.jpg"]);
  });
});
