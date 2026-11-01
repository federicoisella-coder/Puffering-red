# Template core · metodo di lavoro con un modello

Questo repo è un **template**: ogni progetto nuovo parte da una copia. Contiene il metodo, non il prodotto.

Il metodo si regge su tre pezzi che si tengono a vicenda:

1. **Una mappa dichiarata e falsificabile** (`map/MAP.yaml`): a cosa serve ogni modulo, cosa può usare, quale requisito lo giustifica. Uno strumento la verifica contro il codice reale a ogni esecuzione.
2. **Un'unità di lavoro che passa sempre dalla mappa**: prima dell'implementazione il modello produce un'analisi d'impatto con gli strumenti, dichiara il delta della mappa e ti fa le domande che restano aperte.
3. **Giudici esterni** (`judge/`): compilatore, linter, dead code, grafo delle dipendenze, duplicazione, regole di sicurezza, segreti, audit delle dipendenze, scenari, test. Il modello non giudica se stesso. Un cricchetto impedisce di peggiorare.

Tu non leggi il codice. Leggi `VERDICT.md`, la mappa, gli scenari, le domande. Il resto lo giudicano gli strumenti.

## Come si avvia un progetto nuovo

1. Copia questa cartella con il nome del progetto. Apri un terminale nella cartella: `git init && bun install`.
2. Installa gli strumenti che non stanno in npm (una volta sola sul Mac): `brew install oven-sh/bun/bun semgrep gitleaks`, e la linea di Node dichiarata in `.node-version`: `brew install node@24` (vedi "Versione di Node").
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

## La cartella dei progetti

Piatta, e con un solo indice. Niente sottocartelle per categoria: la struttura sta dentro ogni progetto (mappa, intenzioni), non nel filesystem.

```
~/Developer/
  PROJECTS.md         l'indice: un progetto per riga, con data, versione del template, repo, stato
  template-core/      la fabbrica: mai lavorarci dentro, mai /new-project qui; clone del repo GitHub
  <progetto-1>/       un repo per progetto, nato da `git clone template-core`
  <progetto-2>/
```

Ogni progetto porta `.template-version` (il commit del template da cui è nato: lo scrive la skill al momento del clone). `/garden` lo confronta con il template corrente e ti dice cosa è cambiato nel metodo da allora, così decidi tu se e quando portarlo nel progetto; i file del metodo (`judge/`, `security/`, `.claude/`, `CLAUDE.md`, `AGENTS.md`, `.github/`) si portano, i file del progetto non tornano mai indietro. `PROJECTS.md` lo aggiorna la skill; `/spiega` di un progetto non lo legge, è per te.

Questo è l'adattamento di ICM (Interpretable Context Methodology) al nostro caso: "configure the factory, not the product" è il template; i livelli di contesto sono `CLAUDE.md` (sempre), le tabelle **Input** dei comandi (per stadio, con le sezioni da leggere), i riferimenti in `security/` e `intent/`, e i file di lavoro (`CHANGE.md`, `VERDICT.md`, `review-bundle.md`); ogni output intermedio è un file che puoi correggere prima dello stadio successivo; i riferimenti vanno in una direzione sola (gli scenari citano i requisiti, non viceversa); e il contesto caricato ha un budget nella mappa (`context-budget`).

## Un secondo revisore di un'altra famiglia

`/review` applica `security/REVIEW_MANDATE.md` al materiale preparato da `bun run review:bundle`. Lo stesso materiale e lo stesso mandato valgono per un revisore di un altro fornitore: in Conductor apri una seconda chat nello stesso workspace con Codex (o Cursor, OpenCode) in modalità di sola lettura; `AGENTS.md` gli dice chi è e dove sono mandato e materiale. Oppure incolla `judge/out/review-bundle.md` in una finestra del browser. Ogni revisore scrive `judge/out/review-<nome>.md`; `/garden` li confronta e nel tempo vedi quale vale per il tuo progetto. Attenzione: il muro di protezione (permessi, hook, registro) vale solo per Claude Code; un altro agente va tenuto in sola lettura.

## Versione di Node

La regola: **la versione maggiore della linea LTS corrente, dichiarata in `.node-version`, uguale ovunque**. Non "l'ultima disponibile" (le versioni dispari non sono LTS e gli strumenti a volte arrivano dopo) e non un numero esatto (ti perderesti le patch di sicurezza). Due pezzi la fanno rispettare: `.node-version` (tracciato, quindi in ogni workspace e in CI) e il giudice `node-version` (la versione in esecuzione è quella dichiarata). Bun installa i pacchetti ma il programma, i test e i giudici girano su Node (D-004). Il `.npmrc` disattiva gli script di installazione dei pacchetti (`ignore-scripts=true`, bun lo legge), un vettore classico di supply chain; i pacchetti che ne hanno davvero bisogno li abiliti tu. `bunfig.toml` fa rifiutare a bun le versioni pubblicate da meno di 7 giorni.

Aggiornare la linea è una decisione: `/garden` ti avvisa quando esiste una LTS più nuova, tu cambi `.node-version` ed `engines` nel template, installi `node@<nuova>` con brew, e i progetti successivi la ereditano.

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

## La catena verificata, da quello che dici al programma che gira

Sei giudici chiudono gli anelli che prima erano affidati alla disciplina:

| Anello | Giudice | Cosa dimostra |
|---|---|---|
| Richiesta → file toccati | `scope` | `/impact` scrive il perimetro in `intent/CHANGE.md`; un file toccato in `src/` fuori dai moduli dichiarati boccia. È la risposta ai "mille aspetti toccati senza dirlo". |
| Modulo → modulo | `deps-map` (regola `map:encapsulation`) | Tra moduli si importa solo da `src/<modulo>/index.ts`: `surface` nella mappa è un confine, non una descrizione. |
| Scenario → test | `scenario-sync` | Il test porta l'impronta dello scenario; se cambi lo scenario, il test risulta da rigenerare. |
| Requisito → scenario | `requirements` | Ogni requisito attivo ha uno scenario attivo; nessuno scenario cita un requisito rimosso. |
| Codice → mappa → threat model | `surface` | Ogni rotta trovata nel codice è una chiave `exposes` del suo modulo, e ogni chiave compare nel threat model. |
| Codice → programma | `smoke` | `bun run smoke` parte e finisce bene entro 20 secondi. |

E `.github/workflows/judge.yml` fa girare gli stessi giudici su una macchina che il modello non può toccare, con le action inchiodate a un commit (`ci-pinned` lo verifica). Si attiva da solo quando il repo è su GitHub.

## Sicurezza del cantiere e dei prodotti con AI

`security/AI.md` è la pagina da leggere una volta. Riassunto di cosa è attivo senza che tu faccia niente:

- Il modello **non può leggere** `.env`, chiavi, né le cartelle di credenziali del Mac (`~/.ssh`, `~/.aws`, `~/.config/gh`, …), e l'hook blocca i comandi che proverebbero a copiarle o mandarle in rete.
- I **file di regole** (`CLAUDE.md`, `.claude/`, `judge/`, le configurazioni, `.github/`, `.mcp.json`, `package.json`) cambiano solo con una **tua approvazione**: in una sessione interattiva ricevi un prompt; in una modalità senza persona nel loop l'hook blocca.
- `bun install`, `bun add`, `bunx`, `curl`, `wget`, `git push` chiedono conferma. `curl … | sh` è vietato. I server MCP li aggiungi tu.
- Due giudici in più: `deps-provenance` (ogni pacchetto esiste da almeno 90 giorni e ha un repository, contro i nomi inventati dal modello) e `hidden-chars` (caratteri invisibili nel codice). E un **pavimento** sul numero di test: cancellarne uno è una tua decisione, non una pulizia.
- Regole semgrep web (SSRF, path traversal, cookie, CORS, JWT, casualità debole, password in chiaro) e **AI** (output del modello in punti pericolosi, argomenti di strumenti non validati, segreti nel prompt, chiamate senza limite di token).
- `/review` e `/impact` fanno le domande AI quando il progetto chiama un modello; `/new-project` lo chiede al Blocco 2.

- Quattro giudici della filiera che leggono file e non strumenti: `lockfile-registry` (in `bun.lock` tutto dal registro npm, con impronta di integrità), `install-scripts` (ogni pacchetto che vorrebbe eseguire uno script di installazione è riconosciuto in `DEPENDENCIES.md`; `.npmrc` li tiene spenti), `env-contract` (lo schema in `src/config` e `.env.example` hanno le stesse chiavi), `deps-transitive` (cricchetto sul totale dei pacchetti installati, non solo sui 12 dichiarati).
- Regole semgrep sui **log**: niente `process.env`, password, token, header o body interi nei log.
- Un **registro delle azioni** in `~/.judge-audit/<progetto>.jsonl`: ogni comando eseguito e ogni file scritto dal modello, più i tentativi bloccati dall'hook con il motivo. Fuori dal repo, quindi vale per tutti i workspace. `/garden` lo riassume, `/spiega audit` lo racconta.

Cosa resta a te: leggere la definizione di un server MCP prima di approvarlo, non incollare credenziali in un terminale che il modello legge, approvare le modifiche ai file di regole solo dopo averle capite (`/spiega <file>`).

## Come si legge `VERDICT.md`

Esito in cima: **PROMOSSO** o **BOCCIATO**. Poi una tabella, un giudice per riga: cosa controlla, esito, valore adesso, valore prima. Sotto, i dettagli solo dei giudici falliti, il delta della mappa, il delta delle dipendenze, la dimensione rispetto al budget, le domande aperte.

Un giudice bocciato non è un dramma. È un'informazione. Chiedi al modello cosa significa in termini di conseguenze e cosa propone. Le tre risposte possibili:

- **Il codice va corretto**: il modello corregge e rilancia i giudici.
- **Il giudice ha ragione ma hai deciso diversamente** (per esempio accetti una dipendenza in più): alzi il budget in `map/MAP.yaml` o aggiungi la giustificazione in `DEPENDENCIES.md`. Sei tu a farlo, non il modello.
- **Il giudice è troppo severo per questo progetto**: cambi la configurazione e rilanci `./judge/judge.sh --relock`. Solo tu, e solo dopo aver capito cosa stai allentando.

## I due comandi che solo tu lanci

- `./judge/judge.sh --baseline`: registra i conteggi attuali come nuova baseline del cricchetto. Il cricchetto abbassa da solo, non alza mai: per alzare serve `--baseline --force`, cioè una decisione tua.
- `./judge/judge.sh --relock`: riconosce come legittima una modifica alle configurazioni dei giudici.

Il modello non può lanciarli. I file protetti li modifica solo con la tua approvazione: in una sessione interattiva Claude Code ti mostra la richiesta (regole `ask` in `.claude/settings.json`); nelle modalità senza persona nel loop l'hook `judge/lib/guard.mjs` blocca. Se vuoi lavorare sui giudici senza prompt, lancia la sessione con `JUDGE_UNLOCK=1` e poi rimettilo a posto; `config-lock` ti ricorderà di fare `--relock`.

## Adottare un framework

Il template è un progetto Node/TypeScript nudo. Quando un progetto ha bisogno di un framework (Next, SvelteKit, Hono, ecc.), il modello lo aggiunge **dentro** questa struttura: la mappa, i giudici, gli scenari restano. Due regole:

- Il blocco di severità in `tsconfig.base.json` non si tocca; il tsconfig del framework lo estende. Il giudice `config-flags` verifica i flag effettivi, non il file.
- Le scelte "noiose" vincono: autenticazione da un servizio gestito, database con un ORM/query builder noto, deploy su una piattaforma con default sani. Vedi `security/FORBIDDEN.md`.

## Struttura

```
CLAUDE.md               regole per il modello (una pagina)
AGENTS.md               per gli agenti di altri fornitori: leggi CLAUDE.md, sei il revisore, resta in sola lettura
.template-version       il commit del template da cui il progetto è nato
GLOSSARIO.md            il vocabolario per leggere i verdetti
STACKS.md               quale stack per quale progetto, e cosa contiene un pacchetto
DEPENDENCIES.md         ogni dipendenza con la sua giustificazione
intent/                 strato delle intenzioni: progetto, requisiti, decisioni, roadmap, stato, delta corrente (CHANGE.md)
map/                    MAP.yaml (sorgente) e MAP.md (generata dai giudici)
security/               threat model, divieti, regole AI, mandato di revisione, regole semgrep (forbidden, web, ai, logging)
specs/                  scenari in linguaggio naturale
tests/                  un test per scenario, che lo cita per ID
src/                    il codice: una cartella per modulo della mappa
judge/                  i giudici, la baseline, i lucchetti, l'hook di protezione
.node-version           la linea di Node (LTS, solo la maggiore)
.npmrc bunfig.toml      le regole dell'installazione (script spenti, versioni di almeno 7 giorni)
.claude/commands/       i comandi: /spiega /new-project /impact /scenario /judge /review /garden
.github/workflows/      i giudici in CI, action inchiodate a un commit
.conductor/             setup e azioni per Conductor
```

## Esempio incluso

Il template parte con un progetto minimo (tre moduli: `app`, `domain`, `config`; due requisiti; due scenari attivi con i loro test e uno in bozza) così i giudici sono verdi dal primo minuto e vedi com'è fatto un repo che rispetta il metodo. Il comando `/new-project` lo sostituisce con il tuo.
