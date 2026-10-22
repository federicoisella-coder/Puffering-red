# Divieti

> Riducono lo spazio in cui il codice può sbagliare, perché la persona non può valutarlo. Ogni voce è meccanizzata
> (eslint, semgrep, judge) dove possibile; dove non lo è, è una regola per il modello e un controllo di `/review`.
> File protetto: lo cambia solo la persona.

| Vietato | Perché | Invece | Chi lo controlla |
|---|---|---|---|
| `any`, `as Tipo` (salvo `as const`, `as unknown`), `!` non-null | Zittiscono il compilatore, che è il giudice principale | Tipi veri; zod ai bordi | eslint |
| `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, `eslint-disable`, `.skip`, `.only` | Zittiscono gli strumenti | Correggere la causa | eslint, `escape-hatches` |
| `eval`, `new Function`, `setTimeout("stringa")` | Esecuzione di testo come codice | Non serve mai | eslint, semgrep |
| Autenticazione, sessioni, hashing di password scritti in casa | "Abbastanza bene" in sicurezza non basta e nessuno può verificarlo | Un servizio gestito (es. provider di auth) o una libreria consolidata | modello, `/review`, D-003 |
| Crittografia fatta in casa, `createCipher`, md5/sha1 per password | Idem | Primitive moderne di libreria, o nessuna crittografia | semgrep |
| SQL costruito con stringhe (template literal con variabili) | SQL injection | Query parametrizzate, query builder, ORM | semgrep |
| `process.env` fuori da `src/config/` | Valori malformati esplodono lontano dalla causa | `loadEnv()` validato con zod | semgrep, D-002 |
| `rejectUnauthorized: false`, `NODE_TLS_REJECT_UNAUTHORIZED=0` | Spegne la verifica TLS | Certificati corretti | semgrep |
| `innerHTML`, `dangerouslySetInnerHTML`, `document.write` con dati | XSS | Il framework fa l'escaping; markdown sanificato | semgrep |
| `child_process.exec` con stringhe costruite | Command injection | `execFile` con argomenti separati, o niente | semgrep |
| `http://` verso servizi esterni | In chiaro | `https://` | semgrep |
| Dipendenza senza riga in `DEPENDENCIES.md` | Supply chain; nomi inventati dal modello | Prima la giustificazione, poi `npm install`, poi `audit` | `deps-justified` |
| Segreti nel codice o nei commit | Finiscono ovunque | `.env` ignorato, `.env.example` senza valori | gitleaks |
| Esporre dati senza uno scenario di autorizzazione | L'errore più comune e più grave | Uno scenario "l'utente sbagliato riceve un rifiuto" per ogni punto che espone dati | `/review`, threat model |
| Modificare `judge/**`, le configurazioni dei giudici, questo file, `CLAUDE.md` | Il modello non può giudicarsi da sé | Spiegare alla persona cosa cambiare e perché | hook `guard.mjs`, `config-lock` |
