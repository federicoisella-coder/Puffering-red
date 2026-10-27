# Threat model

> Lo scrivi tu, nei tuoi termini, con `/new-project`. Una pagina basta. Il modello lo legge in `/impact` e dichiara
> il "delta della superficie d'attacco" di ogni modifica. Ogni chiave `exposes` di `map/MAP.yaml` (la parte prima di " — ")
> deve comparire tale e quale nella tabella qui sotto: lo verifica il giudice `surface`.

## Cosa c'è di prezioso (asset)
- (esempio) Niente: il programma di esempio non ha dati né utenti.
- Nei progetti veri: dati personali degli utenti, credenziali, chiavi di servizi esterni, la reputazione di chi pubblica.

## Chi potrebbe volerlo (attaccanti) e con quale capacità
- (esempio) Nessuno.
- Nei progetti veri, almeno: un utente registrato che prova a vedere i dati di un altro; un anonimo che manda richieste malformate o in massa; un pacchetto npm compromesso; chi trova una chiave finita per sbaglio nel repo.

## Da dove potrebbe entrare (superficie d'attacco)
| Punto d'ingresso (chiave `exposes`) | Modulo | Chi è fidato | Cosa può fare al massimo |
|---|---|---|---|
| `env PORT, NODE_ENV` | config | chi avvia il programma | Fermare l'avvio con un valore malformato (voluto) |
| `stdout` | app | — | Niente: è output |

## Cosa è fidato e cosa no
- Fidato: il codice nel repo dopo i giudici verdi; l'ambiente di avvio.
- Non fidato: tutto ciò che arriva da una richiesta, un file caricato, un'API esterna, un pacchetto nuovo.

## Cosa succede se va male (impatto)
- (esempio) Niente.
- Nei progetti veri: elencare in ordine di gravità. "Un utente vede i dati di un altro" è quasi sempre in cima.

## Regole che ne derivano (già meccanizzate dove possibile)
- Ogni punto in cui si espongono dati ha uno scenario di autorizzazione in `specs/SCENARIOS.md` ("l'utente sbagliato riceve un rifiuto"). Non lo trova nessuno strumento: va scritto.
- L'ambiente entra solo da `src/config/` (semgrep: `env-outside-config`).
- Niente segreti nel repo (gitleaks).
- Niente dipendenza senza giustificazione e audit (`deps-justified`, `audit`).
- Niente autenticazione, crittografia o SQL fatti in casa (`security/FORBIDDEN.md`).
