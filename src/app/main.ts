/// <reference lib="dom" />
// Module "app": the page entry point (index.html). Loads the catalog, mounts the sea and the parchment, and wires
// a tap on a bottle to its parchment; the pufferfish inflates first and deflates when its parchment closes.
import { mountScene } from "../scene/index.js";
import { createScrollView } from "../scroll/index.js";
import { createApp } from "./app.js";
import { toCatalog } from "./catalog-json.js";

async function boot(): Promise<void> {
  const canvas = document.querySelector("#mare");
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error("index.html needs <canvas id=\"mare\">");
  const response = await fetch("/catalogo.json");
  const app = createApp(toCatalog(response.ok ? await response.json() : []));
  const scroll = createScrollView(document.body);
  let busy = false; // one parchment at a time, also while the pufferfish is still inflating
  const scene = await mountScene(canvas, app.bottles, (id) => {
    const opening = busy ? undefined : app.open(id);
    if (opening === undefined) return;
    busy = true;
    if (opening.delayMs > 0) scene.inflate(id);
    window.setTimeout(() => {
      scroll.show(opening.scroll, () => {
        busy = false;
        scene.deflate(id);
      });
    }, opening.delayMs);
  });
}

boot().catch((e: unknown) => {
  console.error(e);
});
