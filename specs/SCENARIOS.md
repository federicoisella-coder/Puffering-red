# Scenari

> Il contratto che puoi scrivere e leggere. Ogni scenario è un comportamento in linguaggio naturale: Dato / Quando / Allora.
> Il modello lo trasforma in un test in `tests/S-xxx.test.ts` che lo cita per ID; i giudici controllano che ogni scenario
> attivo abbia il suo test e che ogni test citi uno scenario esistente.
>
> Stato: `attivo` (deve avere un test) · `bozza` (ancora in discussione, nessun test richiesto) · `rimosso`.
> Regola d'oro: per ogni punto che espone dati, uno scenario "l'utente sbagliato riceve un rifiuto".

## S-001 · Scena per telefono e computer
Stato: attivo
Requisito: R-001
Dato uno schermo verticale di 390×844 punti (un telefono)
Quando la scena si adatta allo schermo
Allora usa la scena verticale, ingrandita del più grande numero intero di volte che sta tutto nello schermo

Dato uno schermo orizzontale di 1440×900 punti (un computer)
Quando la scena si adatta allo schermo
Allora usa la scena orizzontale, ingrandita del più grande numero intero di volte che sta tutto nello schermo

## S-002 · Una bottiglia per ogni foto
Stato: attivo
Requisito: R-002
Dato un catalogo con 4 foto, una delle quali è il pesce palla
Quando la scena prepara le bottiglie
Allora ci sono 4 bottiglie: 3 di vetro e 1 pesce palla, nell'ordine del catalogo
E le bottiglie di vetro non sono tutte dello stesso colore

Dato che tolgo una foto dal catalogo
Quando la scena prepara le bottiglie
Allora c'è una bottiglia in meno

## S-019 · Le bottiglie galleggiano sull'acqua
Stato: attivo
Requisito: R-002
Dato un mare con un molo in mezzo e 3 bottiglie da sistemare
Quando la scena le dispone
Allora ogni bottiglia sta tutta sull'acqua, nessuna tocca il molo o il cielo, e non si sovrappongono
E la disposizione è la stessa a ogni visita

## S-003 · Toccare una bottiglia apre la pergamena
Stato: attivo
Requisito: R-003
Dato un catalogo con la foto "molo.jpg" e la didascalia "Il molo al tramonto"
Quando tocco la sua bottiglia
Allora la pergamena mostra la versione web della foto e la didascalia "Il molo al tramonto", subito

Dato un nome di bottiglia che non esiste
Quando provo ad aprirla
Allora non si apre niente

## S-004 · Un catalogo sbagliato ferma la pubblicazione
Stato: attivo
Requisito: R-004
Dato un catalogo con una didascalia vuota, oppure due pesci palla, oppure nessun pesce palla, oppure due foto con lo stesso nome, oppure un nome di file con una cartella dentro
Quando la pubblicazione legge il catalogo
Allora si ferma con un messaggio che dice quale bottiglia correggere e perché

Dato un file che non è YAML valido
Quando la pubblicazione legge il catalogo
Allora si ferma con un messaggio che lo dice

Dato un catalogo corretto
Quando la pubblicazione legge il catalogo
Allora ottiene le bottiglie nell'ordine del file

Dato un catalogo senza bottiglie
Quando la pubblicazione legge il catalogo
Allora è valido e il mare resta vuoto

## S-005 · Una foto mancante ferma la pubblicazione
Stato: attivo
Requisito: R-004
Dato un catalogo che cita "barca.jpg" e una cartella foto/ che non la contiene
Quando la pubblicazione prepara le foto
Allora segnala "barca.jpg" come mancante

## S-006 · Il pesce palla si gonfia
Stato: attivo
Requisito: R-005
Dato il pesce palla
Quando lo tocco
Allora si gonfia in 4 fasi, dalla prima (sgonfio) all'ultima (gonfio con le spine), senza mai tornare indietro
E la sua pergamena si apre solo a gonfiaggio finito, in versione speciale

## S-007 · Ogni foto pubblicata è una conversione
Stato: attivo
Requisito: R-006
Dato un catalogo con le foto "molo.jpg" e "barca.webp"
Quando la pubblicazione prepara le foto
Allora per ciascuna c'è una sola conversione verso la cartella pubblicata, in formato web e al massimo 1600 pixel sul lato lungo

## S-008 · Il peso del sito resta sotto controllo
Stato: attivo
Requisito: R-011
Dato una foto pubblicata di 350 KB
Quando la pubblicazione controlla il peso del sito
Allora segnala la foto come troppo pesante (il limite è 300 KB)

Dato una scena con il codice che pesa in tutto 520 KB
Quando la pubblicazione controlla il peso del sito
Allora segnala che supera il limite di 500 KB

Dato foto da 280 KB e una scena con il codice da 400 KB
Quando la pubblicazione controlla il peso del sito
Allora non segnala niente

## S-009 · Statistiche senza dati personali
Stato: attivo
Requisito: R-012
Dato che un visitatore apre la bottiglia "molo"
Quando la statistica viene registrata
Allora GoatCounter riceve solo l'evento "bottiglia/molo", senza nessun dato sul visitatore

## S-010 · La pergamena si chiude
Stato: bozza
Requisito: R-003
Dato una pergamena aperta
Quando tocco fuori dalla pergamena o il pulsante per chiuderla
Allora la pergamena si chiude e torno al mare

## S-011 · La foto pubblicata non contiene la posizione
Stato: bozza
Requisito: R-006
Dato una foto originale con la posizione GPS
Quando la pubblicazione la converte
Allora il file pubblicato non contiene la posizione né altri metadati, ed è largo al massimo 1600 pixel

## S-012 · Lasciare un messaggio
Stato: attivo
Requisito: R-007
Dato un visitatore che scrive un testo e, se vuole, un nome
Quando invia il messaggio
Allora il messaggio viene salvato in attesa e il visitatore vede un ringraziamento

## S-013 · Un messaggio in attesa non si vede (autorizzazione)
Stato: attivo
Requisito: R-008
Dato un messaggio in attesa di approvazione
Quando un visitatore apre il sito
Allora il messaggio non compare né nella scena né nei dati che il sito scarica

## S-014 · Un visitatore non può approvarsi da solo (autorizzazione)
Stato: attivo
Requisito: R-008
Dato un visitatore che invia un messaggio dichiarandolo già approvato
Quando il messaggio viene salvato
Allora resta comunque in attesa

## S-015 · Un messaggio con codice resta testo
Stato: attivo
Requisito: R-007
Dato un messaggio che contiene codice HTML o script
Quando viene mostrato nella sua bottiglia
Allora appare come testo semplice e non viene mai eseguito

## S-016 · Solo la persona modera (autorizzazione)
Stato: attivo
Requisito: R-009
Dato chi non è la persona
Quando prova a vedere, approvare o cancellare i messaggi in attesa
Allora riceve un rifiuto e i messaggi restano come erano

## S-017 · Troppi messaggi dalla stessa fonte
Stato: attivo
Requisito: R-010
Dato un indirizzo che ha già inviato il numero massimo di messaggi nella finestra di tempo
Quando invia un altro messaggio
Allora riceve un rifiuto (429) e il messaggio non viene salvato

## S-018 · Le bottiglie-messaggio in mare
Stato: attivo
Requisito: R-008
Dato 30 messaggi approvati
Quando un visitatore apre il sito
Allora in mare ci sono 10 bottiglie-messaggio: le 8 più recenti e 2 a caso tra le più vecchie
