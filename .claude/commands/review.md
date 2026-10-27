---
model: opus
description: Revisione con mandato fisso da un contesto che non ha scritto il codice
argument-hint: [branch di base, default main]
allowed-tools: Bash(npm run review:bundle *), Bash(git *), Read, Write(judge/out/*)
---

Base di confronto: $ARGUMENTS (se vuoto: `main`).

Questo comando va lanciato in una **chat diversa** da quella che ha implementato (una seconda chat nello stesso
workspace di Conductor, o un revisore di un altro fornitore). Se sei la stessa sessione che ha scritto il codice,
non revisionare tu: delega a un subagente con contesto pulito passandogli questo stesso comando, e riporta il suo
rapporto senza ammorbidirlo.

## Input

| File | Sezioni | Perché |
|---|---|---|
| `security/REVIEW_MANDATE.md` | tutto | Il mandato: chi sei, le domande, il formato. È la fonte unica, non ripeterla qui. |
| `judge/out/review-bundle.md` | tutto | Il materiale, identico per ogni revisore. Lo genera `npm run review:bundle -- <base>`. |

## Procedura

1. `npm run review:bundle -- <base>` (rigenera il materiale dal branch corrente).
2. Applica `security/REVIEW_MANDATE.md` al bundle, nell'ordine delle domande.
3. Scrivi il rapporto in `judge/out/review-claude.md` nel formato del mandato, e riportalo alla persona così com'è.
