// Module "app": what the page does with the catalog — one bottle per photo, and what opening a bottle shows.
import type { Catalog } from "../catalog/index.js";
import { createBottles, PUFF_DURATION_MS, type Bottle } from "../scene/index.js";
import { scrollContent, type ScrollContent } from "../scroll/index.js";
import { bottleOpenedEvent, type StatsEvent } from "../stats/index.js";

interface Opening {
  readonly scroll: ScrollContent;
  readonly event: StatsEvent;
  /** The pufferfish opens its scroll only once fully inflated. */
  readonly delayMs: number;
}

interface App {
  readonly bottles: readonly Bottle[];
  readonly open: (bottleId: string) => Opening | undefined;
}

export function createApp(catalog: Catalog): App {
  return {
    bottles: createBottles(catalog),
    open: (bottleId) => {
      const entry = catalog.find((e) => e.id === bottleId);
      if (entry === undefined) return undefined;
      return {
        scroll: scrollContent(entry),
        event: bottleOpenedEvent(entry.id),
        delayMs: entry.pufferfish ? PUFF_DURATION_MS : 0,
      };
    },
  };
}
