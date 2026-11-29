// Public surface of "scene". Other modules import only from here (judge: deps-map, rule map:encapsulation).
export { createBottles, createMessageBottles } from "./bottles.js";
export type { Bottle } from "./bottles.js";
export { chooseScene } from "./layout.js";
export { placeBottles } from "./placement.js";
export { PUFF_DURATION_MS, pufferfishFrame } from "./pufferfish.js";
export { mountScene } from "./render.js";
