// scenario: S-015 da8231afce1a
import { describe, expect, it } from "vitest";
import { messageScrollContent } from "../src/scroll/index.js";

describe("S-015 · Un messaggio con codice resta testo", () => {
  it("un messaggio contenente tag HTML o script viene restituito intatto come testo piano per textContent", () => {
    const maliciousText = "<script>alert('xss')</script><b>Ciao!</b>";
    const content = messageScrollContent({
      text: maliciousText,
      author: "<img src=x onerror=alert(1)>",
    });

    // Viene trattato come stringa letterale pura, senza trasformazione o interpretazione HTML
    expect(content.caption).toBe(maliciousText);
    expect(content.author).toBe("<img src=x onerror=alert(1)>");
    expect(content.image).toBeUndefined();
  });
});
