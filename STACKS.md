# Stack · quale per quale progetto

Il core del template (intenzioni, mappa, threat model, scenari, rituale, giardiniere, lucchetti) non dipende dal linguaggio. Il **pacchetto** è la parte sottile che cambia: i giudici concreti e le configurazioni di severità.

## Regola di scelta

| Il progetto ha… | Stack | Perché |
|---|---|---|
| Un'interfaccia (sito, app, dashboard, CLI con UI) | **TypeScript strict** | I modelli lo scrivono meglio di tutto; il compilatore severo è il giudice dei "mille aspetti"; zod ai bordi. |
| Dati, analisi, ML, automazione, script | Python (pyright strict + pydantic) | Ecosistema; ma il modello scivola nel non-tipato se pyright strict non è nei giudici. |
| Un servizio o CLI dove contano performance e sicurezza, senza UI | Go, oppure Rust | Compilatori severi, ecosistemi piccoli e vagliati, binario singolo. Rust ha il giudice più forte ma il costo più alto. |
| Tutto il resto | **TypeScript strict** (il default) | La coerenza vale più della scelta ottimale per il singolo progetto: ogni stack in più è un set di giudici da tenere vivo. |

Per chi non legge codice la bilancia pende ancora di più verso TypeScript: il compilatore prende quello che tu non puoi prendere, e quando il modello si incaglia in un linguaggio difficile non puoi aiutarlo.

## Confronto sulle tre paure

| | Effetti a catena | Crescita / boilerplate | Sicurezza | Velocità del modello |
|---|---|---|---|---|
| TypeScript strict | alto (se i flag sono blindati) | medio (npm cresce da solo) | medio (supply chain esposta) | alta |
| Python (pyright strict) | medio | medio | medio (pickle, eval, supply chain) | alta |
| Go | buono (nil per convenzione) | buono (stdlib-first, ma verboso) | buono (govulncheck, GC) | media |
| Rust | il più alto | buono | il più alto (memory safety) | bassa |

## Cosa contiene un pacchetto

Un pacchetto è una cartella `judge/packs/<nome>.mjs` più i file di configurazione alla radice del repo che gli strumenti si aspettano.

**ts-strict** (incluso):

| Giudice | Strumento | Cosa dimostra |
|---|---|---|
| `config-flags` | `tsc --showConfig` | I flag di severità sono accesi nella configurazione effettiva |
| `typecheck` | `tsc` | Zero errori di tipo |
| `lint` | `eslint` + `typescript-eslint` strict | Zero `any`, zero cast, zero pattern pericolosi |
| `deadcode` | `knip` | Zero export, file e dipendenze inutilizzati |
| `deps-map` | `dependency-cruiser` con regole generate da `map/MAP.yaml` | Il grafo reale rispetta la mappa; niente cicli; tra moduli si importa solo da `index.ts` |
| `duplication` | `jscpd` | Duplicazione sotto la baseline |
| `forbidden` | `semgrep` con `security/semgrep/` (forbidden, web, ai, logging) | Zero pattern vietati: eval, SQL grezzo, crypto in casa, TLS spento, env fuori da config; SSRF, path traversal, cookie, CORS, JWT, casualità debole; output LLM in punti pericolosi, strumenti non validati, segreti nel prompt; segreti e campi sensibili nei log |
| `secrets` | `gitleaks` | Zero segreti nel repo |
| `audit` | `bun audit` | Zero vulnerabilità alte o critiche |
| `deps-provenance` | `bun info` | Ogni pacchetto esiste da ≥90 giorni e ha un repository (contro i nomi inventati) |
| `tests` | `vitest` | Tutti i test passano |

**Giudici della catena** (in ogni pacchetto): `context-budget` (righe caricate a ogni turno e a ogni /impact ↔ budget), `scope` (file toccati ↔ delta dichiarato in `intent/CHANGE.md`), `requirements` (requisito ↔ scenario), `scenario-sync` (impronta dello scenario nel test), `surface` (rotte nel codice ↔ `exposes` ↔ threat model), `smoke` (il programma parte), `ci-pinned` (action inchiodate a un commit, versione di Node dal file).

**Giudici della filiera** (in ogni pacchetto): `lockfile-registry` (ogni pacchetto di `bun.lock` dal registro npm con impronta di integrità), `install-scripts` (ogni pacchetto con script di installazione è riconosciuto; `.npmrc` li tiene spenti), `env-contract` (schema zod ↔ `.env.example`), `deps-transitive` (cricchetto sul totale dei pacchetti installati).

**Giudici del core** (in ogni pacchetto): `node-version` (runtime ↔ `.node-version`), `config-lock` (hash delle configurazioni), `map` (mappa ↔ cartelle ↔ requisiti), `specs` (scenari ↔ test), `deps-justified` (dipendenze ↔ `DEPENDENCIES.md`), `escape-hatches` (commenti che zittiscono gli strumenti), `hidden-chars` (caratteri invisibili), `test-count` (pavimento sul numero di test), `size` (righe e dipendenze ↔ budget).

## Aggiungere un pacchetto

Solo quando un progetto reale lo richiede. Tre file: `judge/packs/<nome>.mjs` con i passi dello stack, le configurazioni alla radice, e le righe in `DEPENDENCIES.md`. Il core non si tocca.
