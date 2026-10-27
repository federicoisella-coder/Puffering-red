// scenario: S-002 2785bdfc5b23
import { describe, expect, it } from "vitest";
import { EnvError, loadEnv } from "../src/config/index.js";

describe("S-002 · Ambiente malformato ferma l'avvio", () => {
  it("dato PORT = 'abc', il caricamento si ferma con un errore che nomina la variabile", () => {
    expect(() => loadEnv({ PORT: "abc" })).toThrow(EnvError);
    try {
      loadEnv({ PORT: "abc" });
    } catch (e) {
      expect(e).toBeInstanceOf(EnvError);
      if (e instanceof EnvError) expect(e.variables).toContain("PORT");
    }
  });

  it("date variabili valide, ottengo la porta come numero", () => {
    const env = loadEnv({ PORT: "8080", NODE_ENV: "test" });
    expect(env.PORT).toBe(8080);
    expect(env.NODE_ENV).toBe("test");
  });
});
