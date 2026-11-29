// Module "config": loads and validates environment variables (D-002).
// process.env is forbidden outside this module.
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z
    .string({ error: "La variabile DATABASE_URL è obbligatoria per connettersi a Neon" })
    .url("DATABASE_URL deve essere un URL valido (es. postgres://...)"),
});

export interface Env {
  readonly databaseUrl: string;
}

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const messages = parsed.error.issues.map((i) => i.message).join("; ");
    throw new Error(`Configurazione non valida: ${messages}`);
  }
  return {
    databaseUrl: parsed.data.DATABASE_URL,
  };
}
