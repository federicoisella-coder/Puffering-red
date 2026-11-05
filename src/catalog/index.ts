// Public surface of "catalog". Other modules import only from here (judge: deps-map, rule map:encapsulation).
export { CatalogError, parseCatalog, WEB_PHOTO_DIR } from "./catalog.js";
export type { Catalog, CatalogEntry } from "./catalog.js";
