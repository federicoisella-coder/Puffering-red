---
model: opus
description: Revisione con mandato fisso da un contesto che non ha scritto il codice
argument-hint: [branch di base, default main]
---

Base di confronto: $ARGUMENTS (se vuoto: `main`).

Questo comando va lanciato in una **chat diversa** da quella che ha implementato (una seconda chat nello stesso
workspace di Conductor). Se sei la stessa sessione che ha scritto il codice, non revisionare tu: delega a un subagente
con contesto pulito passandogli questo stesso mandato e i file elencati sotto, e riporta il suo rapporto senza ammorbidirlo.

## Mandato
Trova cosa è sbagliato. Non proporre correzioni, non fare complimenti, non riassumere la modifica.
Non hai scritto questo codice e non devi difenderlo.

## Materiale
- `git diff <base>...HEAD` (il codice) e `git diff <base>...HEAD --stat`
- `map/MAP.yaml` e il suo diff rispetto alla base
- `security/THREAT_MODEL.md`, `security/FORBIDDEN.md`
- `specs/SCENARIOS.md` e i test in `tests/`
- `intent/REQUIREMENTS.md`, `intent/DECISIONS.md`
- `VERDICT.md` (l'ultimo verdetto dei giudici)

## Domande a cui rispondere, nell'ordine
1. **Dati nelle mani sbagliate**: c'è un punto in cui un utente potrebbe vedere o modificare dati non suoi? Ogni
   punto che espone dati ha uno scenario di autorizzazione con un test? Se no, è il primo rilievo.
2. **Input non fidato**: ogni dato che entra da fuori passa da una validazione (zod) prima di essere usato?
3. **Divieti**: qualcosa in `FORBIDDEN.md` è stato violato in un modo che gli strumenti non vedono
   (per esempio un'autenticazione "semplice" scritta a mano, una query costruita in un modo che semgrep non riconosce)?
4. **Mappa**: il codice fa cose che la mappa non dichiara? Un modulo ha acquisito uno scopo che `purpose` non descrive?
5. **Scenari**: i test verificano quello che lo scenario dice, o qualcosa di più comodo? Un test passerebbe anche se la funzionalità fosse rotta?
6. **Dimensione e semplicità**: c'è codice che esiste "per sicurezza" senza un requisito? Astrazioni per un solo caso? Dipendenze che la libreria standard coprirebbe?
7. **Decisioni**: la modifica contraddice una decisione in `intent/DECISIONS.md` senza che sia stata aggiornata?

## Formato del rapporto
Per ogni rilievo: **gravità** (bloccante / importante / minore), **conseguenza** in una frase nei termini della
persona ("un utente potrebbe…", "se X succede, il programma…"), il **punto** (file e funzione), e **cosa dimostrerebbe**
che il rilievo è fondato (uno scenario, un test, un comando). Niente rilievi di stile. Se non trovi niente di
bloccante, dillo in una riga e basta.
