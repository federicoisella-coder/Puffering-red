# Requisiti

> Ogni requisito ha un ID stabile (`R-001`). Ogni modulo in `map/MAP.yaml` cita il requisito che lo giustifica.
> Un modulo il cui requisito è stato rimosso è morto per definizione, anche se qualcuno lo importa ancora.
> Stato: `attivo` · `rimosso` (resta nel file con la data e il motivo: è il registro di cosa è stato ritirato).
> I riferimenti vanno in una direzione sola: gli scenari citano i requisiti (`Requisito: R-001`), mai il contrario
> (giudice `requirements`). Per sapere quali scenari coprono un requisito: `grep "Requisito: R-001" specs/SCENARIOS.md`.

## R-001 · Saluto per nome
Stato: attivo
Il programma, dato un nome, produce un saluto che lo contiene. Un nome vuoto non è un errore silenzioso: viene rifiutato.

## R-002 · Configurazione validata all'avvio
Stato: attivo
Tutto ciò che arriva dall'ambiente (porta, modalità) viene letto una volta sola e validato. Un valore mancante o malformato ferma l'avvio con un messaggio chiaro, invece di produrre un comportamento strano dopo.
