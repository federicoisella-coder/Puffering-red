// scenario: S-016 fd805c07e807
import { describe, expect, it } from "vitest";
import { validateMessage } from "../src/messages/index.js";

describe("S-016 · Solo la persona modera (autorizzazione)", () => {
  it("l'interfaccia pubblica non permette a nessuno di approvare o alterare lo stato dei messaggi", () => {
    // La moderazione avviene esclusivamente nel pannello Neon autenticato (D-003, D-010).
    // Qualunque tentativo di passare parametri di approvazione viene ignorato o neutralizzato.
    const attempt = {
      testo: "Messaggio normale",
      status: "approved",
      approva: true,
    };

    const validated = validateMessage(attempt);
    expect(validated.approved).toBe(false);
  });
});
