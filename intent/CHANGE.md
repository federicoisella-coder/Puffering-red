# Delta corrente

> Scritto da `/impact` prima di ogni modifica; letto dal giudice `scope`. Su un branch, ogni file toccato in `src/`
> deve appartenere a un modulo elencato qui. Le righe sono campi: non cambiare le etichette.

Branch: NoMoreDonuts4U/pixel-art-rpg-portfolio
Richiesta: (1) /new-project, sostituire l'esempio con il portfolio; (2) ripulire la grafica e vedere la scena nel browser in locale
Moduli toccati: app, config, domain, scene, scroll, build
Nuovi moduli: catalog, photos, stats
Altri percorsi: catalogo.yaml, foto/, public/, index.html, .gitignore
Delta della mappa: (1) rimossi config e domain, nuovi catalog, photos, scene, scroll, stats, build. (2) scene disegna sul canvas (mountScene) e dispone le bottiglie sull'acqua (placeBottles); scroll mostra la pergamena (createScrollView); app avvia la pagina; build scrive `public/catalogo.json`. Nessun arco nuovo.
Delta della superficie d'attacco: (2) nuovo `file public/catalogo.json` (il catalogo validato, pubblico come le didascalie); la pagina scarica `/catalogo.json` e `/grafica/*`, già dentro `http GET /*`. Nessuna dipendenza nuova.

## Analisi

**Grafica** · Le 6 immagini di Higgsfield ripulite in `public/grafica/` (20 KB in tutto): griglia ricostruita dai bordi reali
dei pixel, palette ridotta, sfondo trasparente, fogli divisi in sprite. Scena verticale 206×360 e orizzontale 352×196,
con i riflessi delle onde in un livello a parte per animarli. Bottiglie e pesce palla alla stessa grana della scena.
Lo strumento di pulizia resta fuori dal repo (`.context/tools/`): è servito una volta.

**Scena nel browser** · Il canvas ha bisogno dei tipi del browser ("DOM"). `tsconfig.json` è protetto e questa sessione
non può chiedere l'approvazione: i file che usano il browser lo dichiarano con `/// <reference lib="dom" />` (riga
standard di TypeScript, non allenta nessun controllo). Se la persona preferisce la libreria in `tsconfig.json`, la riga sparisce.

**Anteprima locale** · Vite è già installato (lo porta vitest) e si avvia da `node_modules`. Per pubblicare su Netlify
servono `vite` dichiarato in `package.json` e gli script `dev`/`build`: `package.json` è protetto, decide la persona.

**Scenari** · Nuovo S-019 (le bottiglie stanno sull'acqua, non si sovrappongono, sempre nello stesso posto), attivo con test.
S-010 (chiudere la pergamena) resta in bozza: si verifica guardando, non c'è un browser nei test.

## Domande aperte
(nessuna)
