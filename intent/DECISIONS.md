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

## D-005 · 2026-11-05 · Sito statico su Netlify, piano gratuito
Decisione: il sito è statico e gira sul piano gratuito di Netlify (300 crediti al mese, limite rigido: finiti i crediti il sito va in pausa, nessun addebito). Ogni pubblicazione costa 15 crediti: le foto nuove si pubblicano a gruppi; le anteprime sono gratis.
Alternative scartate: Cloudflare Pages (banda gratuita illimitata, ma account nuovo).
Cambierebbe se: i crediti non bastano, o la pausa per errore segnalata sul forum di Netlify (luglio 2026) diventa un problema reale.

## D-006 · 2026-11-05 · Scena sul canvas del browser, impacchettata con Vite, nessun motore di gioco
Decisione: la scena si disegna con il canvas 2D del browser; Vite (già installato come parte di vitest) impacchetta il sito. La pergamena è HTML.
Alternative scartate: Phaser (pagina più pesante, più codice da giudicare per una scena semplice).
Cambierebbe se: servono effetti che il canvas 2D non regge.

## D-007 · 2026-11-05 · Il catalogo è `catalogo.yaml`, validato a ogni pubblicazione
Decisione: un file YAML con chiavi in italiano (`foto`, `didascalia`, `pesce_palla`), letto con `yaml` e validato con zod; il browser riceve il catalogo già validato.
Alternative scartate: JSON (una virgola sbagliata blocca tutto, scritto a mano è fragile).
Cambierebbe se: la persona vuole gestire le foto da un pannello invece che da un file.

## D-008 · 2026-11-05 · Foto ridotte e senza metadati durante la pubblicazione
Decisione: gli originali stanno in `foto/` (il repo è privato); la pubblicazione produce versioni web ridotte e senza metadati (GPS compreso) con sharp. Solo queste vanno online.
Alternative scartate: esportarle a mano già ridotte (lavoro a ogni foto, facile dimenticare il GPS).
Accettato: sharp aggiunge pacchetti alla filiera; la persona alza la baseline `deps-transitive` quando entra.
Cambierebbe se: gli originali diventano troppo pesanti per il repo (allora si caricano già ridotti, e la pubblicazione toglie solo i metadati).

## D-009 · 2026-11-05 · Statistiche con GoatCounter
Decisione: GoatCounter (gratis per siti non commerciali, senza cookie) conta visite e bottiglie aperte. Riceve solo il nome della bottiglia.
Alternative scartate: Umami Cloud (gratis fino a 100.000 eventi al mese, dati tenuti 6 mesi); Netlify Analytics (a pagamento).
Cambierebbe se: GoatCounter cambia le condizioni per i siti personali.

## D-010 · 2026-11-05 · Messaggi (Fase 2) su Neon, attraverso funzioni Netlify
Decisione: i messaggi stanno in un database Neon gratuito (si spegne dopo 5 minuti e si riaccende da solo; oltre i limiti si ferma, non addebita). Il browser parla solo con funzioni Netlify, che applicano il limite per indirizzo di Netlify e validano con zod. La persona modera dal pannello di Neon, con il suo account: nessun login scritto in casa (D-003).
Alternative scartate: Supabase (pausa dopo 7 giorni senza traffico, da sbloccare a mano); Convex (limite per indirizzo da costruire a mano); Netlify Database (consuma i crediti del sito: se finiscono si ferma tutto).
Cambierebbe se: moderare dal pannello di Neon sul telefono risulta scomodo.

## D-011 · 2026-11-05 · Grafica generata con Higgsfield, animata in codice
Decisione: la persona genera i pezzi fermi (scene, bottiglie, pesce palla, pergamena, effetti) con Higgsfield sui prompt del progetto; il modello li ripulisce (griglia, palette, sfondo trasparente). Le animazioni (onde, dondolio, gonfiarsi) sono in codice.
Alternative scartate: disegnata pixel per pixel dal modello (più povera); generata dal modello via treg (il connettore non funziona: team non disponibile).
Cambierebbe se: un connettore permette al modello di generare direttamente.

## D-012 · 2026-11-05 · Libro degli ospiti unico, 10 bottiglie-messaggio in mare
Decisione: i messaggi non sono legati alle foto. In mare ci sono al massimo 10 bottiglie-messaggio verdi, più piccole: le 8 più recenti approvate e 2 pescate a caso tra le più vecchie, diverse a ogni visita.
Alternative scartate: commenti per foto; mostrare tutti i messaggi (il mare si riempie).
Cambierebbe se: i messaggi diventano tanti e la persona vuole un archivio consultabile.

## D-013 · 2026-11-05 · I requisiti di una fase futura stanno nella roadmap
Decisione: `intent/REQUIREMENTS.md` contiene solo requisiti attivi; quelli della Fase 2 sono elencati in `intent/ROADMAP.md` ed entrano nei requisiti quando la fase parte.
Motivo: il giudice `requirements` considera attivo ogni requisito non rimosso e pretende uno scenario attivo con test; un requisito futuro non può averlo.
Cambierebbe se: i requisiti ottengono uno stato "previsto" riconosciuto dai giudici (decisione della persona).
