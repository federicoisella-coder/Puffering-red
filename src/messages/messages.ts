// Module "messages": visitor messages validation, rate-limiting, and bottle selection (R-007, R-008, R-010, D-012).
import { z } from "zod";

export const MAX_TEXT_LENGTH = 500;
export const MAX_NAME_LENGTH = 50;
export const MAX_MESSAGE_BOTTLES = 10;
export const RECENT_BOTTLES_COUNT = 8;
export const RANDOM_OLD_BOTTLES_COUNT = 2;

export interface MessageInput {
  readonly testo: string;
  readonly nome?: string;
}

export interface ValidatedMessage {
  readonly text: string;
  readonly author?: string;
  readonly approved: false; // Always false on creation (R-008, S-014)
}

export interface PublicMessage {
  readonly id: string;
  readonly text: string;
  readonly author?: string;
  readonly createdAt: string;
}

export interface MessageBottle {
  readonly kind: "message";
  readonly id: string;
  readonly text: string;
  readonly author?: string;
}

export class MessageValidationError extends Error {
  constructor(public readonly problems: readonly string[]) {
    super(`Messaggio non valido: ${problems.join("; ")}`);
    this.name = "MessageValidationError";
  }
}

const messageInputSchema = z.object({
  testo: z
    .string({ error: "Il testo del messaggio è obbligatorio" })
    .trim()
    .min(1, "Il testo non può essere vuoto")
    .max(MAX_TEXT_LENGTH, `Il testo non può superare ${MAX_TEXT_LENGTH} caratteri`),
  nome: z
    .string()
    .trim()
    .max(MAX_NAME_LENGTH, `Il nome non può superare ${MAX_NAME_LENGTH} caratteri`)
    .optional(),
  // Reject or ignore any user-supplied approved field (S-014)
  approvato: z.unknown().optional(),
  approved: z.unknown().optional(),
});

export function validateMessage(input: unknown): ValidatedMessage {
  const result = messageInputSchema.safeParse(input);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => issue.message);
    throw new MessageValidationError(problems);
  }

  const { testo, nome } = result.data;
  return {
    text: testo,
    ...(nome && nome.length > 0 ? { author: nome } : {}),
    approved: false, // Always false (S-014)
  };
}

/**
 * Selects up to 10 message bottles from approved messages (D-012, S-018).
 * Takes the 8 most recent messages, plus 2 picked at random from older ones.
 * If total <= 10, returns all of them.
 */
export function selectMessageBottles(
  approvedMessages: readonly PublicMessage[],
  random: () => number = Math.random
): readonly MessageBottle[] {
  if (approvedMessages.length <= MAX_MESSAGE_BOTTLES) {
    return approvedMessages.map(toBottle);
  }

  // Expecting approvedMessages ordered from most recent to oldest
  const recent = approvedMessages.slice(0, RECENT_BOTTLES_COUNT);
  const older = approvedMessages.slice(RECENT_BOTTLES_COUNT);

  const selectedOlder: PublicMessage[] = [];
  const olderPool = [...older];

  for (let i = 0; i < RANDOM_OLD_BOTTLES_COUNT && olderPool.length > 0; i += 1) {
    const index = Math.floor(random() * olderPool.length);
    const chosen = olderPool[index];
    if (chosen !== undefined) {
      selectedOlder.push(chosen);
      olderPool.splice(index, 1);
    }
  }

  return [...recent, ...selectedOlder].map(toBottle);
}

function toBottle(msg: PublicMessage): MessageBottle {
  return {
    kind: "message",
    id: msg.id,
    text: msg.text,
    ...(msg.author ? { author: msg.author } : {}),
  };
}
