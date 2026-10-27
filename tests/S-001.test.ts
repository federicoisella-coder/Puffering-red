// scenario: S-001 45d148accc3f
import { describe, expect, it } from "vitest";
import { EmptyNameError, greet } from "../src/domain/index.js";

describe("S-001 · Saluto per nome", () => {
  it("dato un nome non vuoto, il saluto lo contiene", () => {
    expect(greet("Ada")).toContain("Ada");
  });

  it("dato un nome vuoto o di soli spazi, viene rifiutato con un errore esplicito", () => {
    expect(() => greet("")).toThrow(EmptyNameError);
    expect(() => greet("   ")).toThrow(EmptyNameError);
  });
});
