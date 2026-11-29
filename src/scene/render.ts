/// <reference lib="dom" />
// Module "scene": draws the sea on a canvas and animates it (R-001, R-002, R-005). Everything is drawn at the
// scene's own pixel size on a small canvas, then enlarged by a whole number (chooseScene) so pixels stay sharp;
// beyond the scene, the screen repeats its border pixels (sky above, sea and pier below).
import type { Bottle } from "./bottles.js";
import { chooseScene, type SceneLayout } from "./layout.js";
import { placeBottles, type Box } from "./placement.js";
import { PUFF_DURATION_MS, pufferfishFrame } from "./pufferfish.js";

type Variant = SceneLayout["variant"];
type Puffer = readonly [HTMLImageElement, HTMLImageElement, HTMLImageElement, HTMLImageElement];

const ART = "/grafica/";
const SUBMERGED = 0.22; // share of a bottle below the waterline
const FOAM = "#d8f3f0";
const HIT_MARGIN = 3;
const RAYS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] as const;

interface Pixel {
  readonly x: number;
  readonly y: number;
  readonly color: string;
  readonly phase: number;
}

interface Sea {
  readonly base: HTMLImageElement;
  readonly water: (x: number, y: number) => boolean;
  readonly waves: readonly Pixel[];
  readonly sun: { readonly x: number; readonly y: number; readonly r: number; readonly color: string } | undefined;
}

interface Placed {
  readonly bottle: Bottle;
  readonly box: Box;
}

interface SceneView {
  readonly inflate: (id: string) => void;
  readonly deflate: (id: string) => void;
}

function loadImage(name: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve(img);
    };
    img.onerror = () => {
      reject(new Error(`missing art: ${ART}${name}`));
    };
    img.src = `${ART}${name}`;
  });
}

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d");
  if (ctx === null) throw new Error("canvas 2d not available");
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

function readPixels(img: HTMLImageElement): ImageData {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const ctx = context(c);
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, img.width, img.height);
}

const at = (d: Uint8ClampedArray, i: number): number => d[i] ?? 0;
const rgb = (d: Uint8ClampedArray, o: number): string => `rgb(${at(d, o)} ${at(d, o + 1)} ${at(d, o + 2)})`;

// Water, sun and wave highlights are read from the art itself, so new art needs no code change.
function analyse(base: HTMLImageElement, wavesArt: HTMLImageElement): Sea {
  const { width, height, data } = readPixels(base);
  const deep = new Uint8Array(width * height);
  let horizon = height;
  for (let y = 0; y < height; y += 1) {
    let count = 0;
    for (let x = 0; x < width; x += 1) {
      const o = (y * width + x) * 4;
      const r = at(data, o), g = at(data, o + 1), b = at(data, o + 2);
      if (b > r + 50 && b < 200 && g < 150) {
        deep[y * width + x] = 1;
        count += 1;
      }
    }
    if (horizon === height && count > width / 2) horizon = y;
  }
  const minY = horizon + Math.round(height * 0.04); // not glued to the horizon
  const water = (x: number, y: number): boolean => y >= minY && x >= 0 && x < width && y < height && deep[y * width + x] === 1;

  let sx = 0, sy = 0, sn = 0, sunColor = "";
  for (let y = 0; y < horizon; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const o = (y * width + x) * 4;
      if (at(data, o) > 220 && at(data, o + 1) > 170 && at(data, o + 2) < 130) {
        sx += x;
        sy += y;
        sn += 1;
        sunColor = rgb(data, o);
      }
    }
  }
  const sun = sn > 0 ? { x: sx / sn, y: sy / sn, r: Math.sqrt(sn / Math.PI), color: sunColor } : undefined;

  const w = readPixels(wavesArt);
  const waves: Pixel[] = [];
  for (let y = 0; y < w.height; y += 1) {
    let phase = 0;
    for (let x = 0; x < w.width; x += 1) {
      const o = (y * w.width + x) * 4;
      if (at(w.data, o + 3) === 0) continue;
      if (x === 0 || at(w.data, o - 1) === 0) phase = ((x * 37 + y * 101) % 628) / 100; // a new highlight starts
      waves.push({ x, y, color: rgb(w.data, o), phase });
    }
  }
  return { base, water, waves, sun };
}

export async function mountScene(canvas: HTMLCanvasElement, bottles: readonly Bottle[], onTap: (id: string) => void): Promise<SceneView> {
  const [pb, pw, lb, lw, clear, amber, blue, green, p1, p2, p3, p4, s1, s2, s3] = await Promise.all([
    loadImage("scene-portrait.png"), loadImage("scene-portrait-waves.png"),
    loadImage("scene-landscape.png"), loadImage("scene-landscape-waves.png"),
    loadImage("bottle-clear.png"), loadImage("bottle-amber.png"), loadImage("bottle-blue.png"),
    loadImage("bottle-green.png"),
    loadImage("pufferfish-1.png"), loadImage("pufferfish-2.png"), loadImage("pufferfish-3.png"), loadImage("pufferfish-4.png"),
    loadImage("sparkle-1.png"), loadImage("sparkle-2.png"), loadImage("sparkle-3.png"),
  ] as const);
  const seas: Record<Variant, Sea> = { portrait: analyse(pb, pw), landscape: analyse(lb, lw) };
  const glass = { clear, amber, blue, green };
  const puffer: Puffer = [p1, p2, p3, p4];
  const sparkles = [s1, s2, s3] as const;

  const ctx = context(canvas);
  const stage = document.createElement("canvas");
  const sctx = context(stage);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let layout = chooseScene({ width: 1, height: 1 });
  let origin = { x: 0, y: 0 };
  let puff: { id: string; start: number; inflating: boolean } | undefined;

  const placements = new Map<Variant, readonly Placed[]>();
  const placed = (variant: Variant): readonly Placed[] => {
    const cached = placements.get(variant);
    if (cached !== undefined) return cached;
    const sea = seas[variant];
    const sizes = bottles.map((b) => (b.kind === "photo" ? glass[b.glass] : b.kind === "message" ? green : p4));
    const boxes = placeBottles(sizes, sea.base, sea.water);
    const list = bottles.flatMap((bottle, i) => {
      const box = boxes[i];
      return box === undefined ? [] : [{ bottle, box }];
    });
    placements.set(variant, list);
    return list;
  };

  const pufferImage = (id: string, now: number): HTMLImageElement => {
    if (puff?.id !== id) return p1;
    const elapsed = now - puff.start;
    if (!puff.inflating && elapsed > PUFF_DURATION_MS) puff = undefined;
    const frame = puff === undefined ? 0 : puff.inflating ? pufferfishFrame(elapsed) : 3 - pufferfishFrame(elapsed);
    return puffer[frame] ?? p1;
  };

  const drawBottle = ({ bottle, box }: Placed, i: number, t: number, now: number): void => {
    const bob = Math.round(Math.sin(t / 650 + i * 1.3) * 1.2);
    if (bottle.kind === "photo" || bottle.kind === "message") {
      const img = bottle.kind === "photo" ? glass[bottle.glass] : green;
      const visible = Math.round(img.height * (1 - SUBMERGED));
      sctx.drawImage(img, 0, 0, img.width, visible, box.x, box.y + bob, img.width, visible);
      sctx.fillStyle = FOAM;
      sctx.fillRect(box.x + 2, box.y + bob + visible, img.width - 4, 1);
      return;
    }
    const img = pufferImage(bottle.id, now);
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2 + bob;
    const x = Math.round(cx - img.width / 2), y = Math.round(cy - img.height / 2);
    sctx.drawImage(img, x, y);
    sctx.fillStyle = FOAM;
    sctx.fillRect(x + 3, y + img.height - 2, img.width - 6, 1);
    if (puff?.id !== bottle.id) return;
    for (let k = 0; k < 3; k += 1) {
      const angle = now / 400 + k * 2.09;
      const s = sparkles[(k + Math.floor(now / 150)) % 3] ?? s1;
      sctx.drawImage(s, Math.round(cx + Math.cos(angle) * 19 - s.width / 2), Math.round(cy + Math.sin(angle) * 19 - s.height / 2));
    }
  };

  const drawStage = (now: number): void => {
    const sea = seas[layout.variant];
    const t = still ? 0 : now;
    sctx.drawImage(sea.base, 0, 0);
    if (sea.sun !== undefined) {
      const { x, y, r, color } = sea.sun;
      const lit = Math.floor(t / 600) % 2;
      sctx.fillStyle = color;
      RAYS.forEach(([dx, dy], k) => {
        if (k % 2 !== lit) return;
        const d = dx !== 0 && dy !== 0 ? 0.75 : 1;
        for (let s = 2; s < 4; s += 1) sctx.fillRect(Math.round(x + dx * (r + s) * d), Math.round(y + dy * (r + s) * d), 1, 1);
      });
    }
    for (const p of sea.waves) {
      if (Math.sin(t / 1700 + p.phase * 1.7) < -0.6) continue;
      sctx.fillStyle = p.color;
      sctx.fillRect(p.x + Math.round(Math.sin(t / 1100 + p.phase)), p.y, 1, 1);
    }
    placed(layout.variant).forEach((p, i) => {
      drawBottle(p, i, t, now);
    });
  };

  const present = (): void => {
    const w = stage.width * layout.scale, h = stage.height * layout.scale;
    // Anchored at the bottom, so the pier enters from the screen edge; extra height becomes more sky.
    const ox = Math.floor((canvas.width - w) / 2), oy = canvas.height - h;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(stage, ox, oy, w, h);
    if (ox > 0) {
      ctx.drawImage(stage, 0, 0, 1, stage.height, 0, oy, ox, h);
      ctx.drawImage(stage, stage.width - 1, 0, 1, stage.height, ox + w, oy, canvas.width - ox - w, h);
    }
    if (oy > 0) ctx.drawImage(canvas, 0, oy, canvas.width, 1, 0, 0, canvas.width, oy);
    origin = { x: ox, y: oy };
  };

  const resize = (): void => {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    layout = chooseScene({ width: canvas.width, height: canvas.height });
    const base = seas[layout.variant].base;
    stage.width = base.width;
    stage.height = base.height;
    sctx.imageSmoothingEnabled = false;
    document.documentElement.style.setProperty("--px", `${layout.scale / dpr}px`);
  };

  const hit = (clientX: number, clientY: number): Bottle | undefined => {
    const rect = canvas.getBoundingClientRect();
    const ratio = canvas.width / rect.width;
    const x = ((clientX - rect.left) * ratio - origin.x) / layout.scale;
    const y = ((clientY - rect.top) * ratio - origin.y) / layout.scale;
    const list = placed(layout.variant);
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const p = list[i];
      if (p === undefined) continue;
      const { box } = p;
      if (x >= box.x - HIT_MARGIN && x < box.x + box.width + HIT_MARGIN && y >= box.y - HIT_MARGIN && y < box.y + box.height + HIT_MARGIN) return p.bottle;
    }
    return undefined;
  };

  canvas.addEventListener("click", (e) => {
    const bottle = hit(e.clientX, e.clientY);
    if (bottle !== undefined) onTap(bottle.id);
  });
  canvas.addEventListener("pointermove", (e) => {
    canvas.style.cursor = hit(e.clientX, e.clientY) === undefined ? "default" : "pointer";
  });
  window.addEventListener("resize", resize);
  resize();
  const frame = (now: number): void => {
    drawStage(now);
    present();
    window.requestAnimationFrame(frame);
  };
  window.requestAnimationFrame(frame);

  return {
    inflate: (id) => {
      puff = { id, start: performance.now(), inflating: true };
    },
    deflate: (id) => {
      if (puff?.id === id) puff = { id, start: performance.now(), inflating: false };
    },
  };
}
