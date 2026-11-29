// scenario: S-012 1914ac0d782f
import { describe, expect, it } from "vitest";
import { validateMessage } from "../src/messages/index.js";

describe("S-012 · Lasciare un messaggio", () => {
  it("un visitatore scrive un testo e opzionalmente un nome: messaggio validato e in attesa", () => {
    const result = validateMessage({
      testo: "Un saluto dal molo!",
      nome: "Marco",
    });

    expect(result.text).toBe("Un saluto dal molo!");
    expect(result.author).toBe("Marco");
    expect(result.approved).toBe(false); // Sempre in attesa
  });

  it("un visitatore può lasciare un messaggio senza nome (anonimo)", () => {
    const result = validateMessage({
      testo: "Messaggio anonimo ma sincero.",
    });

    expect(result.text).toBe("Messaggio anonimo ma sincero.");
    expect(result.author).toBeUndefined();
    expect(result.approved).toBe(false);
  });
});
