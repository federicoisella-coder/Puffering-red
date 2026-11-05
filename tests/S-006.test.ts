// scenario: S-006 5d1ad14cd489
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app/index.js";
import { pufferfishFrame } from "../src/scene/index.js";
import { catalogOf, FOUR_PHOTOS } from "./catalogs.js";

describe("S-006 · Il pesce palla si gonfia", () => {
  it("si gonfia in 4 fasi, dalla prima all'ultima, senza mai tornare indietro", () => {
    const frames = Array.from({ length: 101 }, (_, i) => pufferfishFrame(i * 10));
    expect(frames[0]).toBe(0);
    expect(new Set(frames)).toEqual(new Set([0, 1, 2, 3]));
    frames.forEach((frame, i) => {
      if (i > 0) expect(frame).toBeGreaterThanOrEqual(frames[i - 1] ?? 0);
    });
  });

  it("la sua pergamena si apre solo a gonfiaggio finito, in versione speciale", () => {
    const opening = createApp(catalogOf(FOUR_PHOTOS)).open("faro");
    expect(opening?.scroll.special).toBe(true);
    const delay = opening?.delayMs ?? 0;
    expect(pufferfishFrame(delay)).toBe(3);
    expect(pufferfishFrame(delay - 1)).toBe(3);
    expect(delay).toBeGreaterThan(0);
  });
});
