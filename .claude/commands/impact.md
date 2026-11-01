---
model: opus
description: Analisi d'impatto meccanica prima di una modifica, delta della mappa, domande aperte
argument-hint: [cosa vuoi cambiare, nei tuoi termini]
allowed-tools: Bash(node judge/lib/impact.mjs *), Bash(git *), Read, Grep, Glob, Edit(intent/CHANGE.md), Write(intent/CHANGE.md)
---

Richiesta della persona: $ARGUMENTS

Non scrivere codice in questo comando. Produci un'analisi d'impatto e fermati.

## Input (carica solo questo, nell'ordine; le sezioni, non i file interi dove indicato)

| File | Sezioni | Perché |
|---|---|---|
| `map/MAP.yaml` | tutto | I moduli, chi può usare chi, le chiavi `exposes`. |
| `intent/REQUIREMENTS.md` | solo i requisiti `attivo` | Quale requisito giustifica la modifica. |
| `intent/DECISIONS.md` | tutto | Una modifica che contraddice una decisione è una domanda, non una scelta. |
| `security/THREAT_MODEL.md` | la tabella "Da dove potrebbe entrare" e "Cosa succede se va male" | Il delta della superficie d'attacco. |
| `specs/SCENARIOS.md` | solo gli scenari che citano i moduli toccati | Quali scenari cambiano, quali mancano. |
| `intent/STATE.md` | "Domande aperte" | Non riaprire domande già chiuse. |
| `security/AI.md` | solo "Parte 2", solo se la modifica tocca un LLM | Le sei domande AI. |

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

**Delta della superficie d'attacco** · nuovi punti d'ingresso, nuovi dati esposti, nuove dipendenze. Per ogni dato esposto: esiste uno scenario di autorizzazione? Se no, proponilo. Per ogni dipendenza nuova: esiste nel registro, da quanto, con quale repository (`bun info <nome> time.created`, `bun info <nome> repository.url`).

**Se la modifica tocca un LLM** (aggiunge o cambia una chiamata a un modello, uno strumento che il modello può chiamare, un contenuto che entra nel prompt) · rispondi alle sei domande di `security/AI.md`, "Domande che /impact fa", e proponi gli scenari `S-AI-*` che mancano.

**Scenari** · quali scenari esistenti cambiano, quali nuovi servono (in Dato/Quando/Allora, pronti da approvare).

**Requisiti e decisioni** · quale requisito giustifica la modifica (se nessuno: va aggiunto, chiedi). Contraddice una decisione in `intent/DECISIONS.md`? Dillo.

**Domande aperte** · tutto ciò che non è detto e che cambierebbe l'implementazione. Numerate. Sii concreto: "quando X succede, vuoi A o B?".

## 5. Scrivi tutto in `intent/CHANGE.md`: è la superficie di modifica della persona
Non lasciare l'analisi nella chat. Sovrascrivi `intent/CHANGE.md` con il blocco dei campi (etichette esatte: le legge il
giudice `scope`) seguito dall'analisi del punto 4. La persona può correggere il file prima dell'implementazione, e
l'implementazione lo legge come contratto. Su un branch, ogni file toccato in `src/` dovrà appartenere a un modulo
elencato nei campi; un file toccato fuori da questo perimetro boccia il verdetto.

```
# Delta corrente

Branch: <branch corrente>
Richiesta: <una riga>
Moduli toccati: <moduli esistenti, separati da virgola, oppure —>
Nuovi moduli: <moduli da aggiungere alla mappa, oppure —>
Altri percorsi: <cartelle o file fuori da src/ che la modifica toccherà, oppure —>
Delta della mappa: <una riga, oppure nessuno>
Delta della superficie d'attacco: <una riga, oppure nessuno>

## Analisi
<i punti del passo 4: cosa cambia, punti toccati, scenari, requisiti e decisioni>

## Domande aperte
1. <domanda> — Risposta: 
2. <domanda> — Risposta: 
```

Le domande hanno uno spazio "Risposta:" perché la persona può rispondere direttamente nel file. Se durante
l'implementazione scopri che serve toccare un modulo non dichiarato, non allargare il perimetro in silenzio: dillo alla
persona, spiega perché, e aggiorna i campi solo dopo il suo sì.

## 6. Fermati
Se ci sono domande aperte, aspetta le risposte: non supporre. Se non ce ne sono, chiedi conferma del delta della mappa
e degli scenari, poi passa all'implementazione in un messaggio successivo. Registra le risposte che valgono per il futuro
in `intent/DECISIONS.md`.
