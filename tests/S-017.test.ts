// scenario: S-017 55bde9472701
import { describe, expect, it } from "vitest";
import { RateLimiter } from "../src/messages/index.js";

describe("S-017 · Troppi messaggi dalla stessa fonte", () => {
  it("un indirizzo che supera il limite massimo di messaggi nella finestra temporale viene bloccato", () => {
    const limiter = new RateLimiter({
      maxRequests: 3,
      windowMs: 60 * 1000,
    });

    const ip = "192.168.1.10";
    const now = 10000;

    expect(limiter.check(ip, now).allowed).toBe(true);
    expect(limiter.check(ip, now + 1000).allowed).toBe(true);
    expect(limiter.check(ip, now + 2000).allowed).toBe(true);

    // Quarto tentativo: rifiuto (429)
    const fourth = limiter.check(ip, now + 3000);
    expect(fourth.allowed).toBe(false);
    expect(fourth.remaining).toBe(0);
  });
});
