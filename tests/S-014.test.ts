// scenario: S-014 c04c9a605e96
import { describe, expect, it } from "vitest";
import { validateMessage } from "../src/messages/index.js";

describe("S-014 · Un visitatore non può approvarsi da solo (autorizzazione)", () => {
  it("inviare un payload con approved/approvato true produce comunque un messaggio in attesa (approved: false)", () => {
    const maliciousPayload = {
      testo: "Ho provato ad auto-approvarmi!",
      nome: "Hacker",
      approvato: true,
      approved: true,
    };

    const validated = validateMessage(maliciousPayload);
    expect(validated.approved).toBe(false);
  });
});
