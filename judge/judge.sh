#!/usr/bin/env bash
# Il giudice esterno. Uso:
#   ./judge/judge.sh              esegue tutti i giudici, scrive VERDICT.md, esce 1 se bocciato
#   ./judge/judge.sh --tools      verifica gli strumenti installati e spiega come installare i mancanti
#   ./judge/judge.sh --list       elenca i giudici attivi, cosa controllano e con quale regola (usato da /spiega)
#   ./judge/judge.sh --baseline   [solo la persona] registra i conteggi attuali come baseline (solo verso il basso)
#   ./judge/judge.sh --baseline --force   [solo la persona] anche verso l'alto
#   ./judge/judge.sh --relock     [solo la persona] riconosce come legittime le configurazioni attuali
set -euo pipefail
cd "$(dirname "$0")/.."
exec node judge/lib/run.mjs "$@"
