// Module "stats": the GoatCounter event sent when a bottle opens (R-012, D-009).
// It carries the bottle name only: nothing about the visitor.
export interface StatsEvent {
  readonly path: string;
  readonly title: string;
  readonly event: true;
}

export function bottleOpenedEvent(bottleId: string): StatsEvent {
  return { path: `bottiglia/${bottleId}`, title: "Bottiglia aperta", event: true };
}
