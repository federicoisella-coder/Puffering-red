# Glossario · il vocabolario per leggere i verdetti

Non serve saper scrivere codice. Serve capire cosa dicono gli strumenti.

**Modulo** · Una cartella di primo livello in `src/`. Ha uno scopo, una superficie pubblica (cosa offre agli altri), dipendenze permesse, e un requisito che lo giustifica. Se il requisito sparisce, il modulo è morto per definizione.

**Mappa** · `map/MAP.yaml`. La descrizione dichiarata dei moduli e di chi può usare chi. Non è documentazione: è un contratto che uno strumento verifica contro il codice. Ha il diritto di essere sbagliata, basta che il giudice lo dica.

**Dipendenza (interna)** · "Il modulo A usa il modulo B". Un arco nel grafo. La mappa dice quali archi sono permessi.

**Dipendenza (esterna)** · Un pacchetto scritto da altri che il progetto installa. Ogni dipendenza è codice che non hai scritto e non controlli: porta funzionalità, bug corretti da anni, e rischio. Per questo ogni dipendenza ha una riga in `DEPENDENCIES.md`.

**Dipendenza di sviluppo (devDependency)** · Un pacchetto che serve solo per lavorare (i giudici, i test), non per far girare il prodotto.

**Compilatore / type checker** · Lo strumento che controlla i tipi prima dell'esecuzione (`tsc`). In modalità severa, una classe enorme di errori diventa impossibile da ignorare: se cambi una funzione, ogni punto che la usa in modo incompatibile diventa un errore. È il giudice principale dei "mille aspetti toccati".

**Tipo** · Cosa può essere un valore: un numero, un testo, un oggetto con certi campi, "oppure niente". Il compilatore controlla che i tipi tornino.

**Strict** · La famiglia di controlli severi del compilatore. Senza, il compilatore lascia passare cose che esplodono dopo.

**`any`** · "Può essere qualunque cosa". Spegne il compilatore su quel valore. Vietato: è la via d'uscita che il modello cerca quando è incastrato.

**Cast (`as Tipo`)** · "Fidati, è di questo tipo". Un altro modo di zittire il compilatore. Vietato salvo i due casi innocui (`as const`, `as unknown`).

**Linter** · Uno strumento che legge il codice e segnala pattern pericolosi o sciatti (eslint). Non esegue niente.

**Export inutilizzato / dead code** · Codice che nessuno chiama. Lo trova `knip`. Si cancella.

**Duplicazione** · Blocchi di codice quasi identici in più posti. Li trova `jscpd`. Venti copie di un pattern non si rifattorizzano a mano: si trasforma la fonte in una sola.

**Boilerplate** · Codice ripetitivo che serve solo a far funzionare la struttura, senza logica tua. Cresce da solo. Si misura come duplicazione e come righe.

**Righe (LOC)** · Le righe di codice in `src/`. Un numero grezzo ma onesto. Ha un budget nella mappa.

**Budget** · Un limite dichiarato (righe, dipendenze). Il modello rispetta un numero meglio di "cerca di tenerlo snello".

**Baseline** · Il conteggio registrato di ogni violazione. Non si parte da zero su un progetto vero: si registra lo stato e si impedisce di peggiorare.

**Cricchetto** · Il meccanismo per cui i conteggi possono solo scendere. La CI (o il giudice) fallisce se salgono. L'obiettivo resta zero, con una pendenza sostenibile.

**Lucchetto** · L'hash dei file di configurazione dei giudici. Se cambiano senza `--relock`, il giudice lo segnala. Impedisce che il modello allenti i controlli di nascosto.

**Giudice** · Uno strumento che produce un verdetto sul codice senza opinioni. Il modello non è un giudice: è la parte sotto giudizio.

**Verdetto** · `VERDICT.md`. L'esito di tutti i giudici, in italiano, con i numeri.

**Scenario** · Un comportamento scritto in linguaggio naturale: Dato / Quando / Allora. Lo scrivi tu. Il modello lo trasforma in un test che lo cita per ID.

**Test** · Un programma che esegue un pezzo del prodotto e controlla che faccia quello che lo scenario dice. Se lo scenario cambia, il test cambia.

**Test di autorizzazione** · Lo scenario "l'utente sbagliato riceve un rifiuto". Uno per ogni cosa che espone dati. Gli strumenti automatici non lo trovano: va scritto come scenario.

**Endpoint** · Un punto in cui il prodotto riceve richieste da fuori (un indirizzo web, un'API). Ogni endpoint è superficie d'attacco.

**Superficie d'attacco** · L'insieme dei punti in cui qualcuno da fuori può interagire con il sistema. Il threat model la elenca; ogni modifica ne dichiara il delta.

**Threat model** · `security/THREAT_MODEL.md`. Cosa c'è di prezioso, chi potrebbe volerlo, da dove potrebbe entrare, cosa succede se va male. Lo scrivi tu nei tuoi termini.

**403 / 401** · Codici di risposta: 401 "non so chi sei", 403 "so chi sei e non puoi". Quando uno scenario dice "riceve un rifiuto", il test controlla uno di questi.

**Segreto** · Una chiave, una password, un token. Non entra mai nel repo. `gitleaks` controlla che non ci sia; `.env` lo tiene fuori.

**Variabile d'ambiente** · Un valore che arriva da fuori al momento dell'avvio (porta, chiavi, URL). Entra una volta sola, in `src/config/`, validato con zod.

**zod** · La libreria che controlla a runtime che i dati in arrivo da fuori (richieste, file, ambiente) abbiano la forma attesa. Il compilatore controlla dentro; zod controlla ai bordi.

**Audit (delle dipendenze)** · Controllo delle vulnerabilità note nei pacchetti installati (`npm audit`). Una vulnerabilità alta o critica ferma il verdetto.

**Supply chain** · Il rischio che un pacchetto che installi contenga codice malevolo, o che un nome inventato dal modello sia stato registrato da qualcuno con dentro malware. L'unica difesa è non aggiungere dipendenze senza una ragione e un controllo.

**semgrep** · Uno strumento che cerca nel codice pattern vietati (eval, SQL grezzo, crittografia fatta in casa, TLS disabilitato). Le regole sono in `security/semgrep/`.

**Workspace (Conductor)** · Una copia isolata del repo su un suo branch, con la sua chat. L'unità di lavoro indipendente.

**Branch / PR** · Una linea di lavoro separata e la richiesta di unirla a quella principale. Il giudice decide se può essere unita.

**Giardiniere** · Il mandato settimanale (`/garden`): esegue i giudici su tutto, propone PR per ciò che è dimostrabile, e ti consegna la lista delle decisioni che solo tu puoi prendere.

**Delta** · "Cosa cambia rispetto a prima": della mappa, delle dipendenze, della superficie d'attacco. Ogni modifica ne dichiara uno, anche se è "niente".
