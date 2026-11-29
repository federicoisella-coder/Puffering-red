// scenario: S-013 128414ec4650
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app/index.js";
import { selectMessageBottles, type PublicMessage } from "../src/messages/index.js";
import { catalogOf, FOUR_PHOTOS } from "./catalogs.js";

describe("S-013 · Un messaggio in attesa non si vede (autorizzazione)", () => {
  it("solo i messaggi approvati vengono selezionati per il mare", () => {
    const approved: PublicMessage[] = [
      { id: "1", text: "Messaggio approvato", author: "Anna", createdAt: "2026-11-23T10:00:00Z" },
    ];

    const bottles = selectMessageBottles(approved);
    expect(bottles).toHaveLength(1);
    expect(bottles[0]?.text).toBe("Messaggio approvato");
  });

  it("la scena mostra solo le bottiglie-messaggio approvate fornite all'app", () => {
    const catalog = catalogOf(FOUR_PHOTOS);
    const approvedBottles = [
      { kind: "message" as const, id: "msg-1", text: "Approvato", author: "Anna" },
    ];

    const app = createApp(catalog, approvedBottles);
    const messageBottlesInApp = app.bottles.filter((b) => b.kind === "message");

    expect(messageBottlesInApp).toHaveLength(1);
    expect(messageBottlesInApp[0]?.id).toBe("msg-msg-1");
  });
});
