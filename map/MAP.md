# Mappa dei moduli

> Generata dai giudici da `map/MAP.yaml`. Per cambiarla, cambia il sorgente.

```mermaid
graph LR
  app["<b>app</b><br/>Punto di ingresso. Legge la configurazione, compone i…"]
  domain["<b>domain</b><br/>Le regole del saluto. Pura logica, nessun I/O, nessuna…"]
  config["<b>config</b><br/>L'unico punto in cui l'ambiente entra nel programma,…"]
  app --> config
  app --> domain
```

| Modulo | A cosa serve | Cosa offre | Può usare | Giustificato da | Espone |
|---|---|---|---|---|---|
| `app` | Punto di ingresso. Legge la configurazione, compone i moduli, avvia il programma. | main() — nessun altro modulo lo importa. | config, domain | R-001, R-002 | stdout — il saluto |
| `domain` | Le regole del saluto. Pura logica, nessun I/O, nessuna dipendenza. | greet(name) → testo; rifiuta nomi vuoti. | — | R-001 | — |
| `config` | L'unico punto in cui l'ambiente entra nel programma, validato con zod. | loadEnv() → oggetto tipizzato; ferma l'avvio con un messaggio chiaro se l'ambiente è malformato. | — | R-002 | env PORT, NODE_ENV — porta e modalità, validate con zod |

Budget: 4000 righe in `src/` · 10 dipendenze runtime · 20 di sviluppo.
