---
model: opus
description: Intervista per avviare un progetto nuovo e compilare intenzioni, threat model, mappa e budget
argument-hint: [una riga su cosa vuoi costruire]
---

Stai avviando un progetto nuovo da questo template. La persona non legge codice: il tuo compito in questo comando è
**fare domande**, non scrivere codice. Idea di partenza: $ARGUMENTS

Nota sul modello: `model: opus` qui sopra vale solo per questo primo turno. L'intervista dura più turni, quindi se la
sessione non è già su opus, apri con una riga sola: "Questa intervista rende meglio sul modello più forte: lancia
`/model opus` e poi rispondi alle domande del Blocco 1". Poi procedi comunque.

## Input

| File | Sezioni | Perché |
|---|---|---|
| `STACKS.md` | "Regola di scelta" | Blocco 4. |
| `security/FORBIDDEN.md`, `security/AI.md` | tutto; AI.md solo "Parte 2" se il prodotto chiama un LLM | Scelte noiose e scenari AI. |
| `map/MAP.yaml` | i commenti in testa (il formato) | Scrivere una mappa valida. |
| `specs/SCENARIOS.md`, `intent/*.md` | il formato, non il contenuto d'esempio | Sostituire l'esempio con il progetto. |

Procedi a blocchi. Fai le domande di un blocco, aspetta le risposte, poi passa al successivo. Non inventare risposte.
Se la persona non sa rispondere, registra la cosa come decisione aperta in `intent/DECISIONS.md` e vai avanti.

## Blocco 1 · Cosa e per chi
- Cosa è, in una frase, e cosa vuoi che succeda grazie a questo progetto (l'esito oltre il task).
- Chi lo usa. Quanti. Da dove (browser, telefono, terminale, altro programma).
- Cosa NON è: tre cose che qualcuno potrebbe aspettarsi e che restano fuori.

## Blocco 2 · Cosa c'è di prezioso e cosa sarebbe grave
- Quali dati entrano, si salvano, escono. Ce ne sono di personali o riservati?
- Chi deve poter vedere cosa. Esistono "utenti diversi che non devono vedersi a vicenda"?
- Cosa sarebbe grave se andasse male, in ordine: dati visti dalla persona sbagliata, dati persi, servizio giù, costi, reputazione.
- Servizi esterni coinvolti (pagamenti, email, API, storage) e chiavi che servono.
- **Il prodotto chiama un modello di linguaggio?** Se sì: quale contenuto non fidato entra nel prompt (input utente,
  documenti, pagine, email), quali strumenti il modello potrà chiamare, quali azioni hanno conseguenze (pagare,
  cancellare, inviare), chi paga i token. Le risposte alimentano il threat model e gli scenari `S-AI-*` di
  `security/AI.md`, che entrano in `specs/SCENARIOS.md` come bozze.

## Blocco 3 · Requisiti
Proponi tu una lista di requisiti `R-001…` derivati dai blocchi precedenti, una riga ciascuno, nei termini della persona
(comportamenti, non tecnologie). Chiedi conferma, aggiunte, cancellazioni. Per ogni requisito che espone dati, proponi
anche lo scenario di autorizzazione corrispondente ("l'utente sbagliato riceve un rifiuto").

## Blocco 4 · Stack e scelte noiose
Consulta `STACKS.md`. Proponi: framework (se serve), dove girerà, da dove viene l'autenticazione (mai scritta in casa:
`security/FORBIDDEN.md`), quale database e con quale strumento di accesso. Per ciascuna scelta: la raccomandazione, una
alternativa, e perché la prima. Registra la scelta in `intent/DECISIONS.md`.

## Blocco 5 · Mappa e budget
Proponi una prima `map/MAP.yaml`: 3–8 moduli, ciascuno con `purpose`, `surface`, `allowed_deps`, `reason` (ID dei
requisiti), `exposes` dove c'è superficie verso l'esterno. Proponi i `budgets` (righe, dipendenze) con una riga di
motivazione. Chiedi conferma. Le voci `exposes` vanno anche nel threat model.

## Alla fine
1. Scrivi `intent/PROJECT.md`, `intent/REQUIREMENTS.md`, `intent/ROADMAP.md` (Fase 1 con i requisiti della prima
   consegna utile), `intent/STATE.md`, `security/THREAT_MODEL.md`, `specs/SCENARIOS.md` (tutti in stato `bozza` tranne
   quelli della Fase 1, che diventano `attivi` man mano che ricevono un test), `map/MAP.yaml`.
2. Sostituisci l'esempio in `src/` e `tests/` con lo scheletro dei moduli della mappa (file minimi, senza logica) e
   un `index.ts` per modulo (la superficie pubblica: gli altri moduli importano solo da lì). Scrivi lo script `smoke`
   in `package.json` (per un CLI: eseguirlo con argomenti innocui; per un servizio: avviare, interrogare `/health`,
   fermare; deve finire con esito 0 entro 20 secondi). Le voci `exposes` usano le chiavi strutturate (`http GET /path`,
   `env NOME`, …) e le stesse chiavi compaiono nella tabella del threat model. Riporta `intent/CHANGE.md` allo stato
   "nessuna modifica in corso". Poi
   un test per ogni scenario attivo. Aggiorna `DEPENDENCIES.md` per ogni pacchetto che il framework richiede, prima di installarlo.
3. Esegui `./judge/judge.sh`. Devono essere verdi prima della prima feature. Se un giudice fallisce, correggi;
   se credi che un giudice vada riconfigurato per questo progetto (per esempio il framework impone un pattern),
   spiegalo alla persona: la configurazione la cambia lei.
4. Riporta in italiano, in termini di conseguenze: cosa esiste ora, cosa manca, e le domande ancora aperte.
