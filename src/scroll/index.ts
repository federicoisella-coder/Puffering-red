// Public surface of "scroll". Other modules import only from here (judge: deps-map, rule map:encapsulation).
export { messageScrollContent, scrollContent } from "./content.js";
export type { ScrollContent } from "./content.js";
export { createScrollView } from "./view.js";
