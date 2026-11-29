// Module "scroll": what the parchment shows when a bottle opens (R-003); the pufferfish gets the special one (R-005).
import type { CatalogEntry } from "../catalog/index.js";

export interface ScrollContent {
  readonly image?: string;
  readonly caption: string;
  readonly special: boolean;
  readonly author?: string;
}

export function scrollContent(entry: CatalogEntry): ScrollContent {
  return { image: `/${entry.webPhoto}`, caption: entry.caption, special: entry.pufferfish };
}

export function messageScrollContent(message: { text: string; author?: string }): ScrollContent {
  return {
    caption: message.text,
    special: false,
    ...(message.author ? { author: message.author } : {}),
  };
}
