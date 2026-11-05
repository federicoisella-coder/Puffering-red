// scenario: S-019 3cfa10c93709
import { describe, expect, it } from "vitest";
import { placeBottles } from "../src/scene/index.js";

// A 100×100 sea: sky in the top 20 rows, a pier in the columns 40–59.
const AREA = { width: 100, height: 100 };
const isWater = (x: number, y: number): boolean => x >= 0 && x < 100 && y >= 20 && y < 100 && (x < 40 || x >= 60);
const SIZES = [
  { width: 10, height: 20 },
  { width: 10, height: 20 },
  { width: 12, height: 12 },
];

describe("S-019 · Le bottiglie galleggiano sull'acqua", () => {
  it("ogni bottiglia sta tutta sull'acqua, lontano dal molo e dal cielo, e non si sovrappongono", () => {
    const boxes = placeBottles(SIZES, AREA, isWater);
    expect(boxes).toHaveLength(3);
    for (const b of boxes) {
      for (let y = b.y; y < b.y + b.height; y += 1) {
        for (let x = b.x; x < b.x + b.width; x += 1) expect(isWater(x, y)).toBe(true);
      }
    }
    boxes.forEach((a, i) => {
      boxes.slice(i + 1).forEach((b) => {
        const apart = a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
        expect(apart).toBe(true);
      });
    });
  });

  it("la disposizione è la stessa a ogni visita", () => {
    expect(placeBottles(SIZES, AREA, isWater)).toEqual(placeBottles(SIZES, AREA, isWater));
  });
});
