# Mappa dei moduli

> Generata dai giudici da `map/MAP.yaml`. Per cambiarla, cambia il sorgente.

```mermaid
graph LR
  catalog["<b>catalog</b><br/>Legge e valida catalogo.yaml; è il vocabolario comune delle…"]
  photos["<b>photos</b><br/>Prepara le foto per la pubblicazione — una conversione web…"]
  scene["<b>scene</b><br/>La scena — versione verticale o orizzontale, le bottiglie,…"]
  scroll["<b>scroll</b><br/>La pergamena — cosa mostra quando si apre una bottiglia."]
  stats["<b>stats</b><br/>Le statistiche — l'evento per GoatCounter quando si apre…"]
  app["<b>app</b><br/>Il punto d'ingresso della pagina — mette insieme catalogo,…"]
  build["<b>build</b><br/>La pubblicazione — valida il catalogo, verifica le foto,…"]
  scene --> catalog
  scroll --> catalog
  app --> catalog
  app --> scene
  app --> scroll
  app --> stats
  build --> catalog
  build --> photos
```

| Modulo | A cosa serve | Cosa offre | Può usare | Giustificato da | Espone |
|---|---|---|---|---|---|
| `catalog` | Legge e valida catalogo.yaml; è il vocabolario comune delle bottiglie (nome, foto, didascalia, pesce palla). | parseCatalog(testo) → bottiglie nell'ordine del file, oppure CatalogError con i problemi da correggere. | — | R-002, R-004, R-005 | file catalogo.yaml — scritto dalla persona, letto a ogni pubblicazione |
| `photos` | Prepara le foto per la pubblicazione — una conversione web per ogni foto, mai l'originale. | planPhotos(bottiglie, file presenti in foto/) → compiti di conversione e foto mancanti. | — | R-004, R-006, R-011 | file foto/ — gli originali, solo in ingresso; http GET /foto/* — le versioni web, pubbliche per scelta |
| `scene` | La scena — versione verticale o orizzontale, le bottiglie, il gonfiarsi del pesce palla. | chooseScene(schermo), createBottles(catalogo), placeBottles(…), pufferfishFrame(tempo), PUFF_DURATION_MS; mountScene(canvas, bottiglie) disegna e anima, e segnala il tocco. | catalog | R-001, R-002, R-005 | — |
| `scroll` | La pergamena — cosa mostra quando si apre una bottiglia. | scrollContent(bottiglia) → immagine web, didascalia, versione speciale; createScrollView(pagina) la mostra e la chiude. | catalog | R-003, R-005 | — |
| `stats` | Le statistiche — l'evento per GoatCounter quando si apre una bottiglia, senza dati personali. | bottleOpenedEvent(nome della bottiglia) → evento. | — | R-012 | http POST goatcounter — in uscita, solo il nome della bottiglia aperta |
| `app` | Il punto d'ingresso della pagina — mette insieme catalogo, scena, pergamena e statistiche. | createApp(catalogo) → bottiglie, open(nome); main.ts avvia la pagina. Nessun altro modulo lo importa. | catalog, scene, scroll, stats | R-001, R-003, R-005, R-012 | http GET /* — le pagine e la grafica statiche, servite da Netlify |
| `build` | La pubblicazione — valida il catalogo, verifica le foto, controlla il peso del sito. | main da riga di comando (bun run smoke); checkWeights(file) → problemi. | catalog, photos | R-004, R-006, R-011 | stdout — l'esito della pubblicazione e i problemi da correggere; file public/catalogo.json — il catalogo validato, letto dalla pagina |

Budget: 3000 righe in `src/` · 3 dipendenze runtime · 15 di sviluppo.
