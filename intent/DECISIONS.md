# Decisioni

> Il registro delle intenzioni. Ogni decisione che il modello o tu avete preso e che qualcuno potrebbe voler cambiare dopo.
> Il modello la consulta in `/impact`: una modifica che contraddice una decisione registrata è una domanda da farti, non una scelta da prendere.
> Formato: ID, data, decisione, alternative scartate e perché, cosa la farebbe cambiare.

## D-001 · 2026-10-21 · TypeScript strict come stack di default
Decisione: ogni progetto nuovo parte da questo pacchetto, anche quando non è la scelta ottimale per il singolo caso.
Alternative scartate: Rust (giudice più forte, ma quando il modello si incaglia la persona non può aiutarlo); Python (il modello scivola nel non-tipato).
Cambierebbe se: un progetto senza interfaccia dove performance o sicurezza dominano (vedi `STACKS.md`).

## D-002 · 2026-10-21 · L'ambiente entra solo da `src/config/`
Decisione: `process.env` è vietato fuori da `src/config/`. Le variabili vengono validate con zod una volta sola all'avvio.
Alternative scartate: leggere l'ambiente dove serve (comodo, ma i valori malformati esplodono lontano dalla causa).
Cambierebbe se: mai, salvo un framework che impone un altro meccanismo; in quel caso si adatta il confine, non il principio.

## D-003 · 2026-10-21 · Nessuna autenticazione scritta in casa
Decisione: quando un progetto ha utenti, l'autenticazione viene da un servizio gestito o da una libreria consolidata. Il modello non scrive hashing di password, sessioni o token.
Alternative scartate: implementare da zero (il modello lo sa fare "abbastanza bene", che in sicurezza non basta e la persona non può verificarlo).
Cambierebbe se: mai.

## D-004 · 2026-10-28 · bun come gestore dei pacchetti, Node come motore
Decisione: le dipendenze si installano e si controllano con bun (`bun install`, `bun audit`, `bunx`); il codice gira su Node 24 (`.node-version`), test con vitest.
Alternative scartate: bun anche come motore e test runner (cambio molto più grande, test da riscrivere, regola sulla versione di Node da rifare); restare su npm.
Accettato: bun non rifiuta l'installazione su un Node sbagliato (`engine-strict`); resta il giudice `node-version`. In cambio, bun rifiuta le versioni pubblicate da meno di 7 giorni.
Cambierebbe se: serve un motore diverso da Node, o bun smette di leggere `ignore-scripts` da `.npmrc`.
