# Dipendenze

> Ogni pacchetto in `package.json` ha una riga qui, prima di essere installato. Il giudice `deps-justified` controlla
> che le due liste coincidano. Una dipendenza senza riga è una violazione; una riga senza dipendenza è un avviso.
> La riga risponde a: perché non la libreria standard? cosa succederebbe senza? chi la mantiene?

## Runtime (`dependencies`)

| Pacchetto | Perché | Senza |
|---|---|---|
| zod | Valida a runtime ciò che entra da fuori (ambiente, richieste, file). Il compilatore non vede il runtime. | Dati malformati entrerebbero tipizzati come corretti. |

## Sviluppo (`devDependencies`)

| Pacchetto | Perché | Senza |
|---|---|---|
| typescript | Il compilatore: il giudice principale. | Nessun controllo dei tipi. |
| @types/node | Tipi per le API di Node. | Il compilatore non conoscerebbe `process`, `fs`, ecc. |
| tsx | Esegue TypeScript direttamente in sviluppo. | Servirebbe compilare prima di ogni avvio. |
| vitest | Esegue i test degli scenari. | Nessuno scenario verificabile. |
| eslint | Il linter. | Nessun controllo su `any`, cast, pattern pericolosi. |
| @eslint/js | Le regole base di eslint. | eslint senza regole. |
| typescript-eslint | Le regole severe sui tipi (`strict-type-checked`). | eslint non capirebbe TypeScript. |
| knip | Trova export, file e dipendenze inutilizzati. | Il dead code resterebbe invisibile. |
| dependency-cruiser | Verifica il grafo reale delle dipendenze contro la mappa. | La mappa sarebbe documentazione, non un contratto. |
| jscpd | Misura la duplicazione. | Il boilerplate crescerebbe senza numero. |
| yaml | Legge `map/MAP.yaml` dai giudici e da `.dependency-cruiser.cjs`. | La mappa non sarebbe leggibile dagli strumenti. |

## Non in npm (installati con `brew`)

| Strumento | Perché |
|---|---|
| semgrep | Cerca i pattern vietati di `security/FORBIDDEN.md`. |
| gitleaks | Cerca segreti nel repo. |
