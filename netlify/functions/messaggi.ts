// Netlify Function: /api/messaggi (R-007, R-008, R-010, D-010)
import { neon } from "@neondatabase/serverless";
import { loadEnv } from "../../src/config/index.js";
import {
  MessageValidationError,
  RateLimiter,
  selectMessageBottles,
  validateMessage,
  type PublicMessage,
} from "../../src/messages/index.js";

interface NetlifyEvent {
  httpMethod: string;
  headers: Record<string, string | undefined>;
  body: string | null;
}

interface NetlifyResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

const rateLimiter = new RateLimiter();

function jsonResponse(statusCode: number, data: unknown): NetlifyResponse {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
    body: JSON.stringify(data),
  };
}

function getClientIp(headers: Record<string, string | undefined>): string {
  const forwarded = headers["x-forwarded-for"] || headers["client-ip"];
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return "unknown";
}

export async function handler(event: NetlifyEvent): Promise<NetlifyResponse> {
  // CORS Preflight
  if (event.httpMethod === "OPTIONS") {
    return jsonResponse(204, {});
  }

  // GET: Recupera i messaggi approvati (al massimo 10 bottiglie)
  if (event.httpMethod === "GET") {
    try {
      const env = loadEnv();
      const sql = neon(env.databaseUrl);
      
      const rows = await sql`
        SELECT id::text, text, author, created_at as "createdAt"
        FROM messages
        WHERE approved = true
        ORDER BY created_at DESC;
      `;

      const approvedMessages: PublicMessage[] = rows.map((r) => ({
        id: String(r.id),
        text: String(r.text),
        ...(r.author ? { author: String(r.author) } : {}),
        createdAt: String(r.createdAt),
      }));

      const bottles = selectMessageBottles(approvedMessages);
      return jsonResponse(200, bottles);
    } catch (e) {
      console.error("Errore lettura messaggi:", e);
      return jsonResponse(500, { error: "Impossibile recuperare i messaggi al momento" });
    }
  }

  // POST: Invia un nuovo messaggio (sempre in attesa di approvazione)
  if (event.httpMethod === "POST") {
    const ip = getClientIp(event.headers);
    const rateCheck = rateLimiter.check(ip);

    if (!rateCheck.allowed) {
      return jsonResponse(429, {
        error: "Troppi messaggi inviati dalla tua connessione. Riprova più tardi.",
      });
    }

    let payload: unknown;
    try {
      payload = JSON.parse(event.body || "{}");
    } catch {
      return jsonResponse(400, { error: "Formato richiesta non valido (JSON atteso)" });
    }

    try {
      const validated = validateMessage(payload);
      const env = loadEnv();
      const sql = neon(env.databaseUrl);

      // S-014: approved è sempre false nell'INSERT, nessun visitatore può approvarsi da solo
      await sql`
        INSERT INTO messages (text, author, approved)
        VALUES (${validated.text}, ${validated.author ?? null}, false);
      `;

      return jsonResponse(201, {
        success: true,
        message: "Grazie per il tuo messaggio! Sarà visibile sul molo non appena approvato.",
      });
    } catch (e) {
      if (e instanceof MessageValidationError) {
        return jsonResponse(400, { error: e.message, problems: e.problems });
      }
      console.error("Errore salvataggio messaggio:", e);
      return jsonResponse(500, { error: "Impossibile salvare il messaggio al momento" });
    }
  }

  return jsonResponse(405, { error: "Metodo non consentito" });
}
