// Module "scene": where each bottle floats (R-002). Every bottle sits entirely on water, never on the pier or in
// the sky, with a little sea between bottles. A seeded random sequence keeps the layout the same at every visit.
interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Box extends Size {
  readonly x: number;
  readonly y: number;
}

const GAP = 3;
const ATTEMPTS = 400;

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function onWater(box: Box, isWater: (x: number, y: number) => boolean): boolean {
  for (let y = box.y; y < box.y + box.height; y += 1) {
    for (let x = box.x; x < box.x + box.width; x += 1) if (!isWater(x, y)) return false;
  }
  return true;
}

function tooClose(a: Box, b: Box): boolean {
  return a.x < b.x + b.width + GAP && b.x < a.x + a.width + GAP && a.y < b.y + b.height + GAP && b.y < a.y + a.height + GAP;
}

export function placeBottles(sizes: readonly Size[], area: Size, isWater: (x: number, y: number) => boolean, seed = 7): Box[] {
  const random = seededRandom(seed);
  const placed: Box[] = [];
  for (const size of sizes) {
    let onlyWater: Box | undefined;
    let free: Box | undefined;
    for (let i = 0; i < ATTEMPTS && free === undefined; i += 1) {
      const x = Math.floor(random() * (area.width - size.width + 1));
      const y = Math.floor(random() * (area.height - size.height + 1));
      const box = { x, y, width: size.width, height: size.height };
      if (!onWater(box, isWater)) continue;
      onlyWater ??= box;
      if (!placed.some((other) => tooClose(other, box))) free = box;
    }
    // A crowded sea: overlap rather than drop a photo (R-002: every photo is a bottle).
    placed.push(free ?? onlyWater ?? { x: 0, y: area.height - size.height, width: size.width, height: size.height });
  }
  return placed;
}
