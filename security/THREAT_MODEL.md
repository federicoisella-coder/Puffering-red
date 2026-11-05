# Threat model

> Lo scrivi tu, nei tuoi termini, con `/new-project`. Una pagina basta. Il modello lo legge in `/impact` e dichiara
> il "delta della superficie d'attacco" di ogni modifica. Ogni chiave `exposes` di `map/MAP.yaml` (la parte prima di " — ")
> deve comparire tale e quale nella tabella qui sotto: lo verifica il giudice `surface`.

## Cosa c'è di prezioso (asset)
- I crediti gratuiti dei servizi (Netlify, poi Neon): il costo è l'unica vera preoccupazione della persona.
- Le foto originali: possono contenere la posizione GPS; online vanno solo versioni ridotte e senza metadati.
- (Fase 2) I messaggi in attesa di approvazione: nessun visitatore deve vederli prima del sì della persona.
- (Fase 2) La chiave del database Neon e gli account della persona (Netlify, GoatCounter, Neon).
- Fuori ambito per scelta: chi compare nelle foto (responsabilità della persona).

## Chi potrebbe volerlo (attaccanti) e con quale capacità
- Chiunque abbia il link: il sito è aperto; può scaricare tutto ciò che è pubblicato e consumare banda.
- (Fase 2) Un robot di spam: invia messaggi in massa al punto di ingresso pubblico.
- (Fase 2) Un visitatore malizioso: prova a pubblicare insulti o codice, o ad approvarsi da solo un messaggio.
- Un pacchetto npm compromesso, soprattutto quelli che entrano nella pubblicazione (sharp porta binari nativi).
- Chi trova una chiave finita per sbaglio nel repo.

## Da dove potrebbe entrare (superficie d'attacco)
| Punto d'ingresso (chiave `exposes`) | Modulo | Chi è fidato | Cosa può fare al massimo |
|---|---|---|---|
| `file catalogo.yaml` | catalog | la persona | Fermare la pubblicazione con un errore (voluto); un nome di file con cartelle viene rifiutato |
| `file foto/` | photos | la persona | Niente online: gli originali sono solo ingresso, pubblicate solo le conversioni |
| `http GET /foto/*` | photos | chiunque abbia il link | Scaricare le versioni web, pubbliche per scelta; consumare banda (crediti) |
| `http GET /*` | app | chiunque abbia il link | Vedere il sito; consumare banda: a crediti finiti il sito va in pausa, nessun addebito (D-005) |
| `http POST goatcounter` | stats | — (uscita) | GoatCounter riceve solo il nome della bottiglia aperta, nessun dato personale scritto da noi |
| `stdout` | build | — | Niente: è l'esito della pubblicazione |
| `file public/catalogo.json` | build | la pubblicazione | Il catalogo validato per la pagina: nomi delle bottiglie e didascalie, pubblici per scelta |
| (Fase 2) `http POST /api/messaggi` | messages | nessuno | Inviare un messaggio: sempre in attesa, limite per indirizzo, lunghezza massima, validato con zod |
| (Fase 2) `http GET /api/messaggi` | messages | nessuno | Leggere solo i messaggi approvati (al massimo 10) |
| (Fase 2) `env DATABASE_URL` | config | la persona (pannello Netlify) | La chiave di Neon: solo nelle funzioni, mai nella pagina |

## Cosa è fidato e cosa no
- Fidato: il codice nel repo dopo i giudici verdi; `catalogo.yaml` e `foto/` (li scrive la persona, ma vengono comunque validati).
- Non fidato: tutto ciò che arriva da un visitatore (Fase 2), le immagini generate da servizi esterni, un pacchetto nuovo.

## Cosa succede se va male (impatto), in ordine di gravità per la persona
1. Costi imprevisti: esclusi per costruzione, ogni servizio è su un piano gratuito con limite rigido (D-005, D-009, D-010).
2. (Fase 2) Un messaggio offensivo pubblicato sul sito: escluso dall'approvazione obbligatoria (R-008).
3. Una foto originale con la posizione GPS online: esclusa dalla conversione (R-006, D-008).
4. Sito fermo per crediti esauriti o pausa: accettabile.

## Regole che ne derivano (già meccanizzate dove possibile)
- Ogni punto in cui si espongono dati ha uno scenario di autorizzazione in `specs/SCENARIOS.md`: in Fase 2, i messaggi in attesa (S-013), l'auto-approvazione (S-014), la moderazione (S-016).
- I testi dei visitatori si mostrano solo come testo, mai come HTML (semgrep: `innerHTML` vietato).
- L'ambiente entra solo da `src/config/` (semgrep: `env-outside-config`); la chiave di Neon non entra mai nella pagina.
- Niente segreti nel repo (gitleaks). Niente dipendenza senza giustificazione e audit (`deps-justified`, `audit`).
- Niente autenticazione, crittografia o SQL fatti in casa (`security/FORBIDDEN.md`): la moderazione usa l'account Neon della persona.
- Il peso del sito è controllato a ogni pubblicazione (R-011): meno banda, meno crediti.
