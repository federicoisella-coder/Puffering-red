# Template core · metodo di lavoro con un modello

Questo repo è un **template**: ogni progetto nuovo parte da una copia. Contiene il metodo, non il prodotto.

Il metodo si regge su tre pezzi che si tengono a vicenda:

1. **Una mappa dichiarata e falsificabile** (`map/MAP.yaml`): a cosa serve ogni modulo, cosa può usare, quale requisito lo giustifica. Uno strumento la verifica contro il codice reale a ogni esecuzione.
2. **Un'unità di lavoro che passa sempre dalla mappa**: prima dell'implementazione il modello produce un'analisi d'impatto con gli strumenti, dichiara il delta della mappa e ti fa le domande che restano aperte.
3. **Giudici esterni** (`judge/`): compilatore, linter, dead code, grafo delle dipendenze, duplicazione, regole di sicurezza, segreti, audit delle dipendenze, scenari, test. Il modello non giudica se stesso. Un cricchetto impedisce di peggiorare.

Tu non leggi il codice. Leggi `VERDICT.md`, la mappa, gli scenari, le domande. Il resto lo giudicano gli strumenti.

## Come si avvia un progetto nuovo

1. Copia questa cartella con il nome del progetto. Apri un terminale nella cartella: `git init && npm install`.
2. Installa i giudici che non stanno in npm (una volta sola sul Mac): `brew install semgrep gitleaks`.
3. Aggiungi il repo a Conductor. Il setup script (`.conductor/settings.toml`) installa le dipendenze in ogni workspace.
4. Nel primo workspace, lancia `/new-project`: è un'intervista. Il modello ti fa domande a blocchi e compila `intent/`, `security/THREAT_MODEL.md`, una prima `map/MAP.yaml` e i budget di dimensione. Alla fine esegue i giudici: devono essere verdi prima di scrivere la prima feature.
5. Da lì in poi, ogni feature è un workspace: descrivi cosa vuoi, il modello fa `/impact`, ti chiede quello che manca, implementa, lancia `/judge`, ti riporta il verdetto.

## Se ti perdi

`/spiega` è il README vivo: legge lo stato reale del repo (mappa, requisiti, scenari, giudici installati, ultimo verdetto) e lo racconta. `/spiega giudici`, `/spiega mappa`, `/spiega sicurezza`, `/spiega stato`, oppure `/spiega <file o termine>` per un pezzo solo.

## Il rituale, dalla tua parte

| Momento | Cosa fai tu | Cosa fa il modello |
|---|---|---|
| Inizio feature | Descrivi cosa vuoi che succeda, nei tuoi termini | `/impact`: elenco meccanico dei punti toccati, delta della mappa, delta del threat model, domande |
| Domande aperte | Rispondi. Se non sai, dillo: è una decisione da registrare in `intent/DECISIONS.md` | Si ferma finché non rispondi |
| Scenari | Scrivi o approvi gli scenari in `specs/SCENARIOS.md` (Dato / Quando / Allora) | `/scenario`: li trasforma in test che li citano per ID |
| Fine feature | Leggi `VERDICT.md` | `/judge`, poi riporta il verdetto in termini di conseguenze |
| Revisione | Apri una **seconda chat nello stesso workspace** e lancia `/review` | Un contesto che non ha scritto il codice lo esamina con mandato fisso |
| Una volta a settimana | Apri un workspace e lancia `/garden` | Il giardiniere: PR per ciò che è dimostrabile, lista di decisioni per te |

## Quale modello fa cosa

Il criterio: **dove un giudice può prendere l'errore, il modello può essere più economico; dove non c'è nessun giudice, il più forte.** Ogni comando dichiara il suo nella riga `model:` del frontmatter, con gli alias (`opus`, `sonnet`, `haiku`) che puntano sempre all'ultima versione della famiglia. L'override vale per il turno del comando; al messaggio dopo la sessione torna al suo modello.

| Comando | Modello | Perché |
|---|---|---|
| `/new-project` | opus | Nessun giudice controlla un requisito sbagliato o una minaccia dimenticata. È un'intervista a più turni: il frontmatter copre solo l'apertura, per il resto metti la sessione su `/model opus`. |
| `/impact` | opus | Le domande che ti fa sono l'unica rete per le intenzioni non dette e i conflitti con le decisioni. |
| `/review` | opus | Cerca ciò che gli strumenti non vedono: dati nelle mani sbagliate, test che passano a vuoto. |
| `/scenario` | sonnet | Il test lo verifica vitest, la coerenza il giudice `specs`, un test troppo comodo lo cerca `/review`. |
| `/garden` | sonnet | Le potature le verificano i giudici; il resto è riportare dati. |
| `/spiega` | sonnet | Sintesi di molti file. |
| `/judge` | haiku | Traduce un verdetto in conseguenze: il pensiero l'hanno già fatto gli strumenti. È il comando più frequente. |

L'implementazione vera e propria non è un comando e gira sul modello di sessione. Con questi giudici, `sonnet` come default di sessione regge: il disegno lo ha fatto `/impact` su opus, gli errori meccanici li prendono i giudici. Se vuoi il massimo su `/impact` e `/review`, l'alias `best` sceglie il modello più forte disponibile sul tuo account. I file dei comandi sono protetti dall'hook: la riga `model:` la cambi tu.

## Come si legge `VERDICT.md`

Esito in cima: **PROMOSSO** o **BOCCIATO**. Poi una tabella, un giudice per riga: cosa controlla, esito, valore adesso, valore prima. Sotto, i dettagli solo dei giudici falliti, il delta della mappa, il delta delle dipendenze, la dimensione rispetto al budget, le domande aperte.

Un giudice bocciato non è un dramma. È un'informazione. Chiedi al modello cosa significa in termini di conseguenze e cosa propone. Le tre risposte possibili:

- **Il codice va corretto**: il modello corregge e rilancia i giudici.
- **Il giudice ha ragione ma hai deciso diversamente** (per esempio accetti una dipendenza in più): alzi il budget in `map/MAP.yaml` o aggiungi la giustificazione in `DEPENDENCIES.md`. Sei tu a farlo, non il modello.
- **Il giudice è troppo severo per questo progetto**: cambi la configurazione e rilanci `./judge/judge.sh --relock`. Solo tu, e solo dopo aver capito cosa stai allentando.

## I due comandi che solo tu lanci

- `./judge/judge.sh --baseline`: registra i conteggi attuali come nuova baseline del cricchetto. Il cricchetto abbassa da solo, non alza mai: per alzare serve `--baseline --force`, cioè una decisione tua.
- `./judge/judge.sh --relock`: riconosce come legittima una modifica alle configurazioni dei giudici.

Il modello non può lanciarli né modificare i file protetti: un hook di Claude Code (`.claude/settings.json` → `judge/lib/guard.mjs`) glielo impedisce. Se vuoi che li modifichi lui, lancia la sessione con `JUDGE_UNLOCK=1` e poi rimettilo a posto.

## Adottare un framework

Il template è un progetto Node/TypeScript nudo. Quando un progetto ha bisogno di un framework (Next, SvelteKit, Hono, ecc.), il modello lo aggiunge **dentro** questa struttura: la mappa, i giudici, gli scenari restano. Due regole:

- Il blocco di severità in `tsconfig.base.json` non si tocca; il tsconfig del framework lo estende. Il giudice `config-flags` verifica i flag effettivi, non il file.
- Le scelte "noiose" vincono: autenticazione da un servizio gestito, database con un ORM/query builder noto, deploy su una piattaforma con default sani. Vedi `security/FORBIDDEN.md`.

## Struttura

```
CLAUDE.md               regole per il modello (una pagina)
GLOSSARIO.md            il vocabolario per leggere i verdetti
STACKS.md               quale stack per quale progetto, e cosa contiene un pacchetto
DEPENDENCIES.md         ogni dipendenza con la sua giustificazione
intent/                 strato delle intenzioni: progetto, requisiti, decisioni, roadmap, stato
map/                    MAP.yaml (sorgente) e MAP.md (generata dai giudici)
security/               threat model, divieti, regole semgrep
specs/                  scenari in linguaggio naturale
tests/                  un test per scenario, che lo cita per ID
src/                    il codice: una cartella per modulo della mappa
judge/                  i giudici, la baseline, i lucchetti, l'hook di protezione
.claude/commands/       i comandi: /spiega /new-project /impact /scenario /judge /review /garden
.conductor/             setup e azioni per Conductor
```

## Esempio incluso

Il template parte con un progetto minimo (tre moduli: `app`, `domain`, `config`; due requisiti; due scenari attivi con i loro test e uno in bozza) così i giudici sono verdi dal primo minuto e vedi com'è fatto un repo che rispetta il metodo. Il comando `/new-project` lo sostituisce con il tuo.
