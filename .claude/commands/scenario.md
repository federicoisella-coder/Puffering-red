---
model: sonnet
description: Trasforma uno scenario in linguaggio naturale in un test che lo cita per ID
argument-hint: [S-xxx, oppure lo scenario in Dato/Quando/Allora]
---

Scenario: $ARGUMENTS

1. Se è un ID, leggi lo scenario in `specs/SCENARIOS.md`. Se è testo nuovo, riscrivilo in Dato / Quando / Allora nei
   termini della persona, assegnagli il prossimo ID libero, collegalo a un requisito (`R-xxx`) e aggiungilo al file in
   stato `bozza`. Mostra il testo e chiedi conferma prima di proseguire.
2. Un test per scenario, in `tests/S-xxx.test.ts`. Il `describe` cita l'ID e il titolo: `describe("S-001 · Saluto per nome", …)`.
   Un `it` per ogni blocco Dato/Quando/Allora, con il testo dello scenario come nome del test. Nessuna logica nel test
   che non sia nello scenario: se per testarlo serve qualcosa che lo scenario non dice, è una domanda per la persona.
3. Esegui `npx vitest run tests/S-xxx.test.ts`. Se la funzionalità non esiste ancora, il test deve **fallire**
   per il motivo giusto (la funzionalità manca), non per un errore del test. Dillo esplicitamente: "fallisce perché X
   non esiste ancora: è corretto".
4. Porta lo scenario in stato `attivo`.
5. Riporta alla persona: lo scenario, il nome del file di test, l'esito, e se il test potrà essere soddisfatto
   solo con una modifica alla mappa (nuovo modulo, nuovo arco): in quel caso serve `/impact`.

Mai `.skip`, mai `.only`, mai un test che passa a vuoto.
