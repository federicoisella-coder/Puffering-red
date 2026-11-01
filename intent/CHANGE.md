# Delta corrente

> Scritto da `/impact` prima di ogni modifica; letto dal giudice `scope`. Su un branch, ogni file toccato in `src/`
> deve appartenere a un modulo elencato qui. Le righe sono campi: non cambiare le etichette.

Branch: NoMoreDonuts4U/bun-template-update
Richiesta: usare bun invece di npm come gestore dei pacchetti; Node 24 resta il motore
Moduli toccati: —
Nuovi moduli: —
Altri percorsi: package.json, package-lock.json (rimosso), bun.lock (nuovo), bunfig.toml (nuovo), .npmrc, judge/, .claude/, .conductor/, .github/, CLAUDE.md, AGENTS.md, security/, README.md, GLOSSARIO.md, DEPENDENCIES.md, STACKS.md, intent/
Delta della mappa: nessuno
Delta della superficie d'attacco: cambia la filiera di installazione (bun al posto di npm, un'azione GitHub in più); nessun punto d'ingresso nuovo

## Analisi

**Cosa cambia** · Le dipendenze si installano, si controllano e si eseguono con bun (`bun install`, `bun audit`, `bunx`, `bun run`).
Il codice gira ancora su Node 24; vitest e tsx restano.

**Punti toccati** · `node judge/lib/impact.mjs` non parte (manca `node_modules`: il workspace non ha mai installato le dipendenze),
e comunque la modifica non tocca `src/`. L'elenco viene da `grep` su `npm`, `npx`, `package-lock`, `.npmrc`:

| Dove | Cosa deve cambiare | Stato |
|---|---|---|
| `bun.lock` | stessi 289 pacchetti e versioni di `package-lock.json`, tutti con impronta | fatto (`bun install`) |
| `bunfig.toml` (nuovo) | `minimumReleaseAge = 604800` (7 giorni) | fatto |
| `README.md`, `GLOSSARIO.md`, `DEPENDENCIES.md`, `STACKS.md` | comandi citati; bun tra gli strumenti installati con `brew` | fatto |
| `package.json` | `outdated` → `bun outdated`; `"packageManager": "bun@1.3.11"` | fatto |
| `package-lock.json` | rimosso | fatto |
| `.npmrc` | tolta `engine-strict` (bun la ignora); resta `ignore-scripts=true` | fatto |
| `judge/lib/supply-steps.mjs` | `lockfile-registry` e `deps-transitive` leggono `bun.lock`; `install-scripts` legge i `package.json` in `node_modules` (`bun.lock` non registra gli script) | fatto |
| `judge/packs/ts-strict.mjs` | `npx` → `bunx --no-install`; `audit` legge il formato di `bun audit --json`; `deps-provenance` con `bun info` (un campo per chiamata); bun tra gli strumenti di `--tools` | fatto |
| `judge/lib/chain-steps.mjs` | `smoke` con `bun run --silent smoke` | fatto |
| `judge/lib/core-steps.mjs` | `node-version` non pretende più `engine-strict`; `bunfig.toml` nel lucchetto; `bun` tra gli strumenti noti di `deps-justified` | fatto |
| `judge/lib/run.mjs`, `judge/lib/impact.mjs` | `npx` → `bunx --no-install`; suggerimento `bun install --frozen-lockfile` | fatto |
| `judge/lib/guard.mjs` | protegge `bun.lock` e `bunfig.toml` | fatto |
| `judge/lib/review-bundle.mjs` | esclude `bun.lock` dal diff | fatto |
| `judge/locks.json`, `judge/baseline.json` | `--relock` (la persona); la baseline non cambia (289 pacchetti prima e dopo) | la persona |
| `.claude/settings.json` | conferma per `bun install`/`bun add`/`bun remove`/`bunx`; permesso per `bun run`; `bun test` vietato (avvia il runner di bun, non vitest); `bun.lock` non modificabile a mano | fatto |
| `.claude/commands/*.md` | `npm run`/`npm test`/`npm view` → equivalenti bun | fatto |
| `.conductor/settings.toml` | setup `bun install --frozen-lockfile`; `bunx` nelle azioni | fatto |
| `.github/workflows/judge.yml` | `oven-sh/setup-bun@0c5077e51419868618aeaa5fe8019c62421857d6` (v2.2.0) con `bun-version-file: package.json`; `bun install --frozen-lockfile`; Node resta da `setup-node` | fatto |
| `CLAUDE.md`, `AGENTS.md`, `security/AI.md`, `security/FORBIDDEN.md`, `security/REVIEW_MANDATE.md` | comandi citati | fatto |
| `security/THREAT_MODEL.md` | nessuno: non cita comandi | — |

**Verifiche (bun 1.3.11)** · Fatte in cartelle temporanee, non in questo repo:
- `ignore-scripts=true` in `.npmrc`: bun non esegue lo script `postinstall` del progetto; senza `.npmrc` lo esegue. La documentazione di bun: vale anche per `trustedDependencies` e per la sua lista di pacchetti fidati (che include `esbuild`).
- `bun pm trust <pacchetto>` esegue lo script anche con `ignore-scripts=true`: è il modo per abilitarne uno.
- `minimumReleaseAge`: con 7 giorni bun sceglie knip 6.42.1 (9 giorni) invece della 6.43.0 (4 giorni).
- `bunx --no-install` e `bun run` eseguono gli strumenti con Node 24, non con bun; senza il pacchetto installato `bunx --no-install` si ferma.
- `bun run --silent smoke` esce con 0. `bun install --frozen-lockfile` non cambia niente.
- `bun audit --json` restituisce `{ "<pacchetto>": [ { severity, title, url, … } ] }` (provato con lodash 4.17.20 in una cartella temporanea).
- `bun info <nome> <campo>`: un campo assente o un pacchetto inesistente escono con codice 1. `deps-provenance` senza cache legge date e repository di tutti i 12 pacchetti.
- `install-scripts` ora trova solo `esbuild`: il `fsevents` installato non ha script (npm lo segnava per un'etichetta del registro). La riga in `DEPENDENCIES.md` resta, non fa danno.

**Giudici (`./judge/judge.sh`, a fine lavoro)** · 29 verdi, 4 rossi, tutti fuori dalla portata del modello:
- `config-lock`: i file protetti cambiati vanno riconosciuti con `--relock` (la persona).
- `forbidden`, `secrets`: semgrep e gitleaks non installati su questa macchina.
- `scope`: confronta con il `main` locale, fermo a `cd351fa` (due commit indietro rispetto a `origin/main`). Rispetto a `origin/main` nessun file in `src/` è cambiato.

**Delta della mappa** · nessuno: nessun modulo, arco o `exposes` cambia.

**Delta della superficie d'attacco** ·
- Si perde: il rifiuto di installare su un Node diverso da quello dichiarato (bun ignora `engine-strict`). Resta il giudice `node-version`.
- Resta: gli script d'installazione spenti (`ignore-scripts=true` in `.npmrc`, letto da bun).
- Si guadagna: bun rifiuta le versioni pubblicate da meno di 7 giorni già all'installazione (`minimumReleaseAge`).
- Nuovo in CI: l'azione `oven-sh/setup-bun`, fissata a un commit.
- Nessuna dipendenza npm nuova; bun si installa con `brew` come semgrep e gitleaks.

**Scenari** · nessuno cambia: S-001 e S-002 descrivono il comportamento del programma, non l'installazione.

**Requisiti e decisioni** · nessun conflitto con D-001…D-003. Nuova decisione D-004.

## Domande aperte
1. Bun anche come motore o solo come gestore dei pacchetti? — Risposta: solo gestore dei pacchetti, Node resta il motore.
2. File protetti da modificare: procedo? — Risposta: sì.
3. Rinunciare a `engine-strict` all'installazione? — Risposta: sì.
4. Aggiungere l'età minima all'installazione? — Risposta: sì. Valore proposto: 7 giorni (le patch di sicurezza arrivano lo stesso entro una settimana).
5. La sessione gira senza una persona che approvi (`bypassPermissions`): l'hook blocca ogni file protetto, anche con il sì della domanda 2. Serve una sessione interattiva (approvi file per file) oppure `JUDGE_UNLOCK=1` all'avvio. — Risposta: sessione interattiva, file approvati uno per uno.
6. Revisione: il giudice `audit` passa anche quando il registro risponde con un errore. Provato con un registro finto che risponde `{"error": …}`: `bun audit --json` lo stampa ed esce con 1, il giudice conta 0 vulnerabilità. Correzione proposta in `judge/packs/ts-strict.mjs`: `bun audit --json --audit-level=high`, e se l'uscita non è 0 ma non ci sono vulnerabilità alte o critiche, il giudice boccia ("audit non riuscito"). — Risposta: variante. `--audit-level` non cambia l'uscita di bun 1.3.11 (lodash con `critical`: esce con 1 senza vulnerabilità critiche), quindi la regola proposta boccerebbe un progetto con sole vulnerabilità moderate. Il giudice boccia quando la risposta non è un elenco di avvisi per pacchetto, o quando l'uscita non è 0 e non c'è nessun pacchetto. Provato: repo 0, lodash 1 (alta), registro in errore 1 ("audit non riuscito"), sola moderata 0 con la nota.
7. Revisione: `Bash(bun run *)` in `.claude/settings.json` lascia eseguire senza conferma qualunque file (`bun run qualcosa.ts`), non solo gli script di `package.json` come faceva `npm run *`. Correzione proposta: permettere solo gli script elencati in `package.json` (`bun run test`, `bun run typecheck`, …). — Risposta: sì. In `.claude/settings.json` un permesso per ciascuno dei 12 script (con argomenti solo per `test` e `review:bundle`); in `.claude/commands/garden.md` lo stesso buco, ristretto a `deadcode`, `dup`, `outdated`.
