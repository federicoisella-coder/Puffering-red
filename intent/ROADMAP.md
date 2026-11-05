# Roadmap

> Dove si sta andando, a fasi. Ogni fase elenca i requisiti che realizza e finisce con i giudici verdi.
> `/new-project` la compila; `/impact` la consulta per capire in quale fase cade una modifica.

## Fase 0 · Fondamenta — completata
Requisiti: (esempio del template, rimosso il 2026-11-05)
Esito: giudici verdi sul progetto di esempio.

## Fase 1 · Il portfolio — in corso
Requisiti: R-001, R-002, R-003, R-004, R-005, R-006, R-011, R-012
Esito: il sito è online su Netlify con le foto della persona; gli amici toccano le bottiglie e il pesce palla.
Fatto: le regole pure (catalogo, scelta della scena, bottiglie, pergamena, gonfiarsi del pesce palla, piano delle foto, peso, statistiche), con i test.
Da fare, in ordine:
1. ~~Ripulire la grafica e metterla nel repo~~ — fatto, `public/grafica/`.
2. ~~Disegnare la scena nel browser~~ — fatto; i file del browser dichiarano `/// <reference lib="dom" />` finché la persona non sceglie la libreria "DOM" in `tsconfig.json`.
3. Foto ridotte e senza GPS con sharp (D-008): la persona alza la baseline `deps-transitive`.
4. Pubblicazione con Vite su Netlify; account GoatCounter (la persona).
5. Le foto vere e le didascalie in `catalogo.yaml` (la persona).

## Fase 2 · I messaggi
Requisiti previsti (entrano in `intent/REQUIREMENTS.md` quando la fase parte, D-013):
- R-007 · Lasciare un messaggio: un visitatore scrive un testo (obbligatorio, con lunghezza massima) e, se vuole, un nome.
- R-008 · Approvazione: un messaggio diventa visibile a tutti solo dopo che la persona l'ha approvato.
- R-009 · Moderazione: la persona approva o cancella i messaggi in attesa dal telefono, senza toccare file; solo lei può farlo.
- R-010 · Freno allo spam: i robot vengono scartati; troppi messaggi dalla stessa fonte in poco tempo vengono rifiutati.
Esito: i messaggi approvati galleggiano come bottiglie verdi (D-012); la persona modera dal pannello di Neon (D-010).
