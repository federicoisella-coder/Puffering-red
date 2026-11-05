// scenario: S-001 c4204899ec62
import { describe, expect, it } from "vitest";
import { chooseScene } from "../src/scene/index.js";

function fitsAt(scale: number, scene: { width: number; height: number }, screen: { width: number; height: number }): boolean {
  return scene.width * scale <= screen.width && scene.height * scale <= screen.height;
}

describe("S-001 · Scena per telefono e computer", () => {
  it("su un telefono verticale usa la scena verticale, col più grande ingrandimento intero che sta nello schermo", () => {
    const screen = { width: 390, height: 844 };
    const layout = chooseScene(screen);
    expect(layout.variant).toBe("portrait");
    expect(Number.isInteger(layout.scale)).toBe(true);
    expect(fitsAt(layout.scale, layout, screen)).toBe(true);
    expect(fitsAt(layout.scale + 1, layout, screen)).toBe(false);
  });

  it("su un computer orizzontale usa la scena orizzontale, col più grande ingrandimento intero che sta nello schermo", () => {
    const screen = { width: 1440, height: 900 };
    const layout = chooseScene(screen);
    expect(layout.variant).toBe("landscape");
    expect(Number.isInteger(layout.scale)).toBe(true);
    expect(fitsAt(layout.scale, layout, screen)).toBe(true);
    expect(fitsAt(layout.scale + 1, layout, screen)).toBe(false);
  });
});
