---
model: opus
description: Analisi d'impatto meccanica prima di una modifica, delta della mappa, domande aperte
argument-hint: [cosa vuoi cambiare, nei tuoi termini]
allowed-tools: Bash(node judge/lib/impact.mjs *), Bash(git *), Read, Grep, Glob
---

Richiesta della persona: $ARGUMENTS

Non scrivere codice in questo comando. Produci un'analisi d'impatto e fermati.

## 1. Leggi il contesto
`map/MAP.yaml`, `intent/REQUIREMENTS.md`, `intent/DECISIONS.md`, `security/THREAT_MODEL.md`, `specs/SCENARIOS.md`, `intent/STATE.md`.

## 2. Individua i bersagli
Identifica i file e i simboli (funzioni, tipi) che la modifica tocca direttamente. Usa Grep e Glob, non la memoria.

## 3. Fai produrre l'elenco dei punti toccati allo strumento, non a te
Per ogni bersaglio: `node judge/lib/impact.mjs <percorso-file-o-nome-simbolo>`.
Lo strumento restituisce chi importa quel file (diretto e transitivo) e dove compare quel simbolo. Quell'elenco è
l'analisi d'impatto. Il tuo contributo è commentarlo, non sostituirlo.

## 4. Scrivi l'analisi, in questo formato

**Cosa cambia** · una frase nei termini della persona.

**Punti toccati (dallo strumento)** · elenco file/moduli, raggruppati per modulo della mappa. Per ciascuno: deve cambiare, o deve solo continuare a funzionare?

**Delta della mappa** · moduli nuovi, rimossi, archi nuovi in `allowed_deps`, `exposes` nuovi. Oppure "nessun delta" (i giudici lo verificheranno).

**Delta della superficie d'attacco** · nuovi punti d'ingresso, nuovi dati esposti, nuove dipendenze. Per ogni dato esposto: esiste uno scenario di autorizzazione? Se no, proponilo.

**Scenari** · quali scenari esistenti cambiano, quali nuovi servono (in Dato/Quando/Allora, pronti da approvare).

**Requisiti e decisioni** · quale requisito giustifica la modifica (se nessuno: va aggiunto, chiedi). Contraddice una decisione in `intent/DECISIONS.md`? Dillo.

**Domande aperte** · tutto ciò che non è detto e che cambierebbe l'implementazione. Numerate. Sii concreto: "quando X succede, vuoi A o B?".

## 5. Fermati
Se ci sono domande aperte, aspetta le risposte: non supporre. Se non ce ne sono, chiedi conferma del delta della mappa
e degli scenari, poi passa all'implementazione in un messaggio successivo. Registra le risposte che valgono per il futuro
in `intent/DECISIONS.md`.
