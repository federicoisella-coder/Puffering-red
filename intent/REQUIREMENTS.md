# Requisiti

> Ogni requisito ha un ID stabile (`R-001`). Ogni modulo in `map/MAP.yaml` cita il requisito che lo giustifica.
> Un modulo il cui requisito è stato rimosso è morto per definizione, anche se qualcuno lo importa ancora.
> Stato: `attivo` · `rimosso` (resta nel file con la data e il motivo: è il registro di cosa è stato ritirato).
> I riferimenti vanno in una direzione sola: gli scenari citano i requisiti (`Requisito: R-001`), mai il contrario
> (giudice `requirements`). Per sapere quali scenari coprono un requisito: `grep "Requisito: R-001" specs/SCENARIOS.md`.
> I requisiti della Fase 2 (R-007…R-010) sono in `intent/ROADMAP.md`: entrano qui quando la fase parte (D-013).

## R-001 · La scena
Stato: attivo
Un molo sul mare in pixel art originale, con onde e sole animati. Pensata prima per il telefono in verticale,
funziona anche sul computer. I pixel restano nitidi: la grafica si ingrandisce solo di un numero intero di volte.

## R-002 · Le bottiglie
Stato: attivo
Ogni foto del catalogo è una bottiglia che galleggia. Aggiungere o togliere una foto dal catalogo aggiunge o toglie
una bottiglia, senza toccare altro.

## R-003 · La pergamena
Stato: attivo
Toccando una bottiglia si apre una pergamena con la foto e la didascalia. Si chiude e si torna al mare.

## R-004 · Il catalogo
Stato: attivo
Un solo file, `catalogo.yaml`, scritto dalla persona, elenca foto, didascalie e quale bottiglia è il pesce palla.
Un errore nel file (foto mancante, didascalia vuota, due pesci palla) ferma la pubblicazione con un messaggio che dice
cosa correggere: niente sito rotto online.

## R-005 · Il pesce palla
Stato: attivo
Una bottiglia speciale: si gonfia al tocco e apre la sua foto e il suo testo con effetti speciali.

## R-006 · Foto leggere e senza posizione
Stato: attivo
Le foto online sono ridotte per il telefono e senza dati GPS. Gli originali non vanno mai online.

## R-011 · Costo zero garantito
Stato: attivo
Tutto gira su piani gratuiti con limite rigido. Il sito resta leggero perché la banda consuma i crediti gratuiti:
ogni foto online al massimo 300 KB, la scena con il codice al massimo 500 KB.

## R-012 · Statistiche
Stato: attivo
La persona sa quante visite ci sono e quali bottiglie vengono aperte, senza cookie, senza banner e senza dati
personali dei visitatori.

## R-007 · Lasciare un messaggio
Stato: attivo
Un visitatore scrive un testo (obbligatorio, con lunghezza massima) e, se vuole, un nome.

## R-008 · Approvazione
Stato: attivo
Un messaggio diventa visibile a tutti solo dopo che la persona l'ha approvato.

## R-009 · Moderazione
Stato: attivo
La persona approva o cancella i messaggi in attesa dal telefono, senza toccare file; solo lei può farlo.

## R-010 · Freno allo spam
Stato: attivo
I robot vengono scartati; troppi messaggi dalla stessa fonte in poco tempo vengono rifiutati.
