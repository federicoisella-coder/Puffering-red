// Module "app": what the page does with the catalog and messages — bottles and what opening them shows.
import type { Catalog } from "../catalog/index.js";
import type { MessageBottle } from "../messages/index.js";
import { createBottles, createMessageBottles, PUFF_DURATION_MS, type Bottle } from "../scene/index.js";
import { messageScrollContent, scrollContent, type ScrollContent } from "../scroll/index.js";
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

export function createApp(catalog: Catalog, messageBottles: readonly MessageBottle[] = []): App {
  const photoBottles = createBottles(catalog);
  const msgBottles = createMessageBottles(messageBottles);
  const allBottles = [...photoBottles, ...msgBottles];

  return {
    bottles: allBottles,
    open: (bottleId) => {
      if (bottleId.startsWith("msg-")) {
        const rawId = bottleId.slice(4);
        const msg = messageBottles.find((m) => m.id === rawId || `msg-${m.id}` === bottleId);
        if (msg === undefined) return undefined;
        return {
          scroll: messageScrollContent({ text: msg.text, ...(msg.author ? { author: msg.author } : {}) }),
          event: bottleOpenedEvent(bottleId),
          delayMs: 0,
        };
      }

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
