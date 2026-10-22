# Scenari

> Il contratto che puoi scrivere e leggere. Ogni scenario è un comportamento in linguaggio naturale: Dato / Quando / Allora.
> Il modello lo trasforma in un test in `tests/S-xxx.test.ts` che lo cita per ID; i giudici controllano che ogni scenario
> attivo abbia il suo test e che ogni test citi uno scenario esistente.
>
> Stato: `attivo` (deve avere un test) · `bozza` (ancora in discussione, nessun test richiesto) · `rimosso`.
> Regola d'oro: per ogni punto che espone dati, uno scenario "l'utente sbagliato riceve un rifiuto".

## S-001 · Saluto per nome
Stato: attivo
Requisito: R-001
Dato un nome non vuoto, "Ada"
Quando chiedo il saluto
Allora ottengo un testo che contiene "Ada"

Dato un nome vuoto o fatto solo di spazi
Quando chiedo il saluto
Allora viene rifiutato con un errore esplicito, non un saluto vuoto

## S-002 · Ambiente malformato ferma l'avvio
Stato: attivo
Requisito: R-002
Dato che la variabile PORT vale "abc"
Quando il programma carica la configurazione
Allora si ferma con un errore che nomina la variabile sbagliata

Dato che tutte le variabili sono valide
Quando il programma carica la configurazione
Allora ottengo un oggetto con la porta come numero

## S-003 · (esempio di scenario di autorizzazione, da adattare)
Stato: bozza
Requisito: —
Dato un utente autenticato A e un documento che appartiene a B
Quando A apre il documento di B
Allora riceve un rifiuto (403) e nessun dato del documento
