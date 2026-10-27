---
model: sonnet
description: Spiega come funziona questo repo e il metodo di lavoro, leggendo lo stato reale, come un README vivo
argument-hint: [vuoto = panoramica · oppure: rituale, giudici, mappa, scenari, sicurezza, comandi, stato, oppure un file o un termine]
allowed-tools: Bash(./judge/judge.sh --list), Bash(./judge/judge.sh --tools), Bash(git *), Read, Grep, Glob
---

Argomento richiesto: $ARGUMENTS

Spiega il funzionamento di questo repo a una persona tecnica che **non legge codice**. Non è una spiegazione del metodo in astratto: è un README vivo, costruito sullo stato attuale del repo. Leggi i file, non ripetere a memoria.

## Materiale da leggere prima di rispondere
- `README.md`, `CLAUDE.md`, `GLOSSARIO.md`, `STACKS.md` — il metodo
- `intent/PROJECT.md`, `intent/REQUIREMENTS.md`, `intent/ROADMAP.md`, `intent/STATE.md`, `intent/DECISIONS.md` — cosa si sta costruendo e dove si è
- `map/MAP.md` — la mappa leggibile (generata)
- `specs/SCENARIOS.md` — gli scenari e il loro stato
- `security/THREAT_MODEL.md`, `security/FORBIDDEN.md` — cosa è prezioso e cosa è vietato
- `./judge/judge.sh --list` — i giudici attivi (è la fonte di verità, non un elenco scritto a mano)
- `./judge/judge.sh --tools` — quali strumenti esterni mancano
- `VERDICT.md` se esiste — l'ultimo verdetto
- `.claude/commands/*.md` — i comandi disponibili (leggi la riga `description` di ciascuno)

## Se l'argomento è vuoto: la panoramica
In quest'ordine, ogni sezione breve, in italiano, senza gergo non spiegato (se usi un termine del glossario, spiegalo in mezza riga):

1. **Cosa è questo repo** — il progetto (da `intent/PROJECT.md`) e il fatto che segue un metodo: il codice lo scrive il modello, la persona governa intenzioni, mappa, scenari, sicurezza, e legge i verdetti.
2. **Le tre cose che si tengono a vicenda** — la mappa falsificabile, l'unità di lavoro che passa dalla mappa, i giudici esterni con il cricchetto. Una frase ciascuna su *perché* esistono (dead code, boilerplate, effetti a catena, crescita, sicurezza).
3. **Il rituale di una modifica** — i cinque passi (`/impact` → domande → scenari → implementazione → `/judge`), detti come "cosa fai tu / cosa fa il modello".
4. **I giudici attivi, adesso** — la tabella da `--list`, con una riga introduttiva: nessuno di loro è un'opinione, sono strumenti. Segnala quelli mancanti da `--tools`.
5. **Lo stato del progetto, adesso** — i moduli dalla mappa con il loro scopo, i requisiti attivi, gli scenari attivi e in bozza, l'ultimo verdetto se c'è, le domande aperte, la fase corrente.
6. **Cosa non può fare il modello** — i file protetti e i due comandi riservati alla persona (`--baseline`, `--relock`), e perché.
7. **Cosa puoi fare adesso** — i comandi disponibili con la loro descrizione, e un suggerimento concreto sul prossimo passo dato lo stato.

## Se l'argomento è un tema
- `rituale` → solo il punto 3, con un esempio concreto preso da questo progetto (un requisito reale, un modulo reale).
- `giudici` → il punto 4 esteso: per ogni giudice, cosa dimostra, cosa succede quando fallisce, e cosa la persona può decidere (correggere / alzare un budget o la baseline / riconfigurare con `--relock`).
- `mappa` → come leggere `map/MAP.yaml` campo per campo, con i moduli reali; perché è un contratto e non documentazione; come si cambia (solo con un delta dichiarato in `/impact`).
- `scenari` → come scrivere uno scenario (Dato/Quando/Allora), gli stati, il legame con i test, la regola d'oro sull'autorizzazione; gli scenari reali di questo progetto.
- `sicurezza` → threat model, divieti, quali giudici li applicano, cosa resta affidato a `/review` perché nessuno strumento lo vede.
- `comandi` → ogni comando: quando si usa, cosa chiede, cosa produce.
- `stato` → solo il punto 5, più esteso.
- `audit` → leggi `~/.judge-audit/<nome-progetto>.jsonl` e racconta cosa ha fatto il modello negli ultimi giorni: comandi, file scritti, tentativi bloccati e perché. Senza giudizi: è un registro.

## Se l'argomento è un file o un termine
Spiega cosa è, a cosa serve nel metodo, chi lo legge e chi lo scrive (la persona, il modello, o un giudice), e cosa succede se cambia. Per un termine, parti dalla voce del `GLOSSARIO.md` e aggiungi un esempio da questo repo.

## Regole
- Niente codice nella risposta, salvo un nome di file o di comando.
- Niente "dovrebbe", "in teoria": se una cosa non è verificabile dai file, dillo.
- Se trovi un'incoerenza tra i file (un requisito citato che non esiste, uno scenario attivo senza test, un comando descritto nel README che non c'è), segnalala alla fine in una sezione **Incoerenze trovate**: è un'informazione utile, non un fallimento.
- Lunghezza: la panoramica sta in una pagina; un tema in mezza.
