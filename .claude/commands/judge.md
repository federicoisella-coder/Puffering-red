---
model: haiku
description: Esegue tutti i giudici e riporta il verdetto in termini di conseguenze
allowed-tools: Bash(./judge/judge.sh), Bash(node judge/lib/*), Read
---

## Input

| File | Sezioni | Perché |
|---|---|---|
| `VERDICT.md` (dopo l'esecuzione) | l'intestazione, poi solo "Perché è bocciato" e "Domande aperte" | È tutto ciò che serve: i giudici promossi non vanno riletti. |
| `GLOSSARIO.md` | solo le voci dei giudici bocciati, se servono per spiegare | Tradurre in conseguenze. |

## Procedura

1. Esegui `./judge/judge.sh` (senza opzioni: `--baseline` e `--relock` sono riservati alla persona).
2. Leggi `VERDICT.md`.
3. Riporta alla persona, in italiano:
   - L'esito in una riga: promosso o bocciato, e quanti giudici hanno fallito.
   - Per ogni giudice fallito: **cosa significa in termini di conseguenze** (non di codice), con il numero
     ("3 export che nessuno usa", "la dimensione è salita di 240 righe oltre la baseline", "un pattern di SQL
     costruito a stringhe in src/db"), e cosa proponi di fare.
   - Il delta della mappa e delle dipendenze, se presenti.
   - Le domande aperte, se presenti.
4. Se un giudice è "mancante" (strumento non installato), dillo: non è un verdetto, è un buco.
   Lo strumento lo installa la persona (`./judge/judge.sh --tools` spiega come).
5. Se credi che un giudice abbia torto, dillo con il motivo, e **non aggirarlo**: non allentare configurazioni,
   non aggiungere eccezioni, non toccare la baseline. Decide la persona.

Il lavoro non è finito finché il verdetto non è "promosso" e le domande aperte non sono zero.
