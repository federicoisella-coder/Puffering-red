// scenario: S-018 abf35f992d9c
import { describe, expect, it } from "vitest";
import { selectMessageBottles, type PublicMessage } from "../src/messages/index.js";

describe("S-018 · Le bottiglie-messaggio in mare", () => {
  it("con 30 messaggi approvati, ci sono 10 bottiglie: 8 più recenti e 2 pescate tra le più vecchie", () => {
    // 30 messaggi ordinati dal più recente (id 0) al più vecchio (id 29)
    const messages: PublicMessage[] = Array.from({ length: 30 }, (_, i) => ({
      id: String(i),
      text: `Messaggio ${i}`,
      author: `Autore ${i}`,
      createdAt: new Date(Date.now() - i * 60000).toISOString(),
    }));

    // Simula una funzione casuale deterministica per il test
    let callCount = 0;
    const fakeRandom = () => {
      callCount += 1;
      return callCount === 1 ? 0 : 0.5;
    };

    const bottles = selectMessageBottles(messages, fakeRandom);

    expect(bottles).toHaveLength(10);
    // Le prime 8 sono esattamente le 8 più recenti
    const first8Ids = bottles.slice(0, 8).map((b) => b.id);
    expect(first8Ids).toEqual(["0", "1", "2", "3", "4", "5", "6", "7"]);

    // Le restanti 2 provengono dal gruppo dei più vecchi (id >= 8)
    const older2Ids = bottles.slice(8).map((b) => b.id);
    expect(older2Ids).toHaveLength(2);
    older2Ids.forEach((id) => {
      expect(Number(id)).toBeGreaterThanOrEqual(8);
    });
  });

  it("con meno di 10 messaggi approvati, mostra tutti i messaggi presenti", () => {
    const messages: PublicMessage[] = Array.from({ length: 5 }, (_, i) => ({
      id: String(i),
      text: `Messaggio ${i}`,
      createdAt: new Date(Date.now() - i * 60000).toISOString(),
    }));

    const bottles = selectMessageBottles(messages);
    expect(bottles).toHaveLength(5);
  });
});
