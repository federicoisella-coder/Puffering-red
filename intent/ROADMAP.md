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

## Fase 2 · I messaggi — in corso
Requisiti: R-007, R-008, R-009, R-010
Requisiti entrati in `intent/REQUIREMENTS.md` (D-013).
Da fare, in ordine:
1. Moduli `messages` e `config` nella mappa, threat model aggiornato, scenari S-012–S-018 attivi.
2. Logica pura dei messaggi (validazione, selezione delle bottiglie-messaggio) con i test.
3. Funzioni Netlify (`POST /api/messaggi`, `GET /api/messaggi`) con validazione zod e rate limit.
4. Bottiglie-messaggio verdi nella scena.
5. La persona crea il database Neon, configura `DATABASE_URL` su Netlify.
Esito: i messaggi approvati galleggiano come bottiglie verdi (D-012); la persona modera dal pannello di Neon (D-010).
