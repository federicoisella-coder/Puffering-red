# Delta corrente

> Scritto da `/impact` prima di ogni modifica; letto dal giudice `scope`. Su un branch, ogni file toccato in `src/`
> deve appartenere a un modulo elencato qui. Le righe sono campi: non cambiare le etichette.

Branch: fase-2-messaggi
Richiesta: Avviare la Fase 2 — lasciare e leggere messaggi, con moderazione e antispam (R-007…R-010, D-010, D-012)
Moduli toccati: app, scene
Nuovi moduli: messages, config
Altri percorsi: intent/REQUIREMENTS.md, intent/ROADMAP.md, intent/STATE.md, intent/CHANGE.md, intent/DECISIONS.md, map/MAP.yaml, security/THREAT_MODEL.md, specs/SCENARIOS.md, .env.example, DEPENDENCIES.md, netlify/functions/
Delta della mappa: nuovi moduli `messages` (logica dei messaggi, validazione, selezione bottiglie-messaggio; dipende da `config`) e `config` (carica la chiave di Neon da `DATABASE_URL`, validata con zod). `app` aggiunge `messages` tra le dipendenze. `scene` riceve anche le bottiglie-messaggio (tipo `message`).
Delta della superficie d'attacco: nuovi `http POST /api/messaggi` (invio messaggio, validato con zod, rate limit per indirizzo di Netlify), `http GET /api/messaggi` (legge solo gli approvati, al massimo 10), `env DATABASE_URL` (chiave di Neon, solo nelle funzioni). Nuova dipendenza runtime `@neondatabase/serverless`.

## Analisi

**Modulo `messages`** · La logica pura: validazione del messaggio (testo obbligatorio con lunghezza massima, nome opzionale),
selezione delle 10 bottiglie-messaggio (8 più recenti approvate + 2 a caso tra le più vecchie), tipo `MessageBottle`
per la scena. Nessun SQL: le query parametrizzate stanno nelle funzioni Netlify.

**Modulo `config`** · Carica `DATABASE_URL` da `process.env` e lo valida con zod. Unico punto dove si legge l'ambiente (D-002).

**Funzioni Netlify** · In `netlify/functions/`, fuori da `src/`: gestiscono HTTP, connessione a Neon, rate limit
per l'indirizzo del visitatore (fornito da Netlify nelle intestazioni). Validano con zod, usano query parametrizzate
(SQL grezzo costruito con stringhe è vietato, D-010 dice "SQL grezzo" è vietato ma le query parametrizzate di
@neondatabase/serverless usano template literal sicuri con escaping automatico).

**Scenari** · S-012…S-018 attivati (erano in bozza): ogni punto che espone dati ha il suo scenario di autorizzazione
(S-013, S-014, S-016). S-015 (codice HTML resta testo) verifica la regola semgrep su innerHTML.

## Domande aperte
(nessuna)
