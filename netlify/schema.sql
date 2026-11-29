-- Schema SQL per il database Neon (Fase 2, D-010)
-- Esegui questo script nella SQL Console di Neon (https://console.neon.tech)

CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  text VARCHAR(500) NOT NULL,
  author VARCHAR(50),
  approved BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indice per ottimizzare la lettura dei soli messaggi approvati in ordine cronologico inverso
CREATE INDEX IF NOT EXISTS idx_messages_approved_created ON messages (approved, created_at DESC);
