// Module "scene": one floating bottle per catalog photo, in catalog order (R-002). Glass colours rotate
// so neighbouring bottles look different; the pufferfish is the special bottle (R-005).
import type { Catalog } from "../catalog/index.js";

const GLASSES = ["clear", "amber", "blue"] as const;

export type Bottle =
  | { readonly kind: "photo"; readonly id: string; readonly glass: (typeof GLASSES)[number] }
  | { readonly kind: "pufferfish"; readonly id: string }
  | { readonly kind: "message"; readonly id: string; readonly text: string; readonly author?: string };

export function createBottles(catalog: Catalog): Bottle[] {
  let glassIndex = 0;
  return catalog.map((entry): Bottle => {
    if (entry.pufferfish) return { kind: "pufferfish", id: entry.id };
    const glass = GLASSES[glassIndex % GLASSES.length] ?? "clear";
    glassIndex += 1;
    return { kind: "photo", id: entry.id, glass };
  });
}

export function createMessageBottles(
  messages: readonly { readonly id: string; readonly text: string; readonly author?: string }[]
): Bottle[] {
  return messages.map((m) => ({
    kind: "message",
    id: `msg-${m.id}`,
    text: m.text,
    ...(m.author ? { author: m.author } : {}),
  }));
}
