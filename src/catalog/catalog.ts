// Module "catalog": reads and validates catalogo.yaml, the single file the person edits (R-004, D-007).
// Every problem is reported in Italian with the bottle number, so the person knows what to fix.
import { parse } from "yaml";
import { z } from "zod";

export const WEB_PHOTO_DIR = "foto";

export interface CatalogEntry {
  readonly id: string;
  readonly photo: string;
  readonly webPhoto: string;
  readonly caption: string;
  readonly pufferfish: boolean;
}

export type Catalog = readonly CatalogEntry[];

export class CatalogError extends Error {
  constructor(public readonly problems: readonly string[]) {
    super(`Invalid catalog: ${problems.join("; ")}`);
    this.name = "CatalogError";
  }
}

const MAX_CAPTION = 500;
const PHOTO_FILE = /^[a-z0-9][a-z0-9_-]*\.(jpe?g|png|webp)$/i;

const entrySchema = z.strictObject({
  foto: z
    .string({ error: "manca il nome del file" })
    .regex(PHOTO_FILE, "solo il nome del file in foto/ (lettere, numeri, - e _), che finisce in .jpg, .png o .webp"),
  didascalia: z
    .string({ error: "manca la didascalia" })
    .trim()
    .min(1, "la didascalia è vuota")
    .max(MAX_CAPTION, `la didascalia supera ${MAX_CAPTION} caratteri`),
  pesce_palla: z.boolean({ error: "scrivi true, oppure togli la riga" }).default(false),
});

const fileSchema = z.strictObject(
  { bottiglie: z.array(entrySchema, { error: "'bottiglie' deve essere un elenco (anche vuoto: bottiglie: [])" }) },
  { error: "il catalogo deve contenere la voce 'bottiglie:'" },
);

function where(path: readonly PropertyKey[]): string {
  const [first, index, field] = path;
  if (typeof index !== "number") return first === undefined ? "" : `${String(first)}: `;
  return field === undefined ? `bottiglia ${index + 1}: ` : `bottiglia ${index + 1}, ${String(field)}: `;
}

function describe(issue: z.core.$ZodIssue): string {
  const message = issue.code === "unrecognized_keys" ? `voce sconosciuta: ${issue.keys.join(", ")}` : issue.message;
  return `${where(issue.path)}${message}`;
}

function crossChecks(entries: Catalog): string[] {
  const problems: string[] = [];
  const firstById = new Map<string, number>();
  entries.forEach((entry, i) => {
    const first = firstById.get(entry.id);
    if (first === undefined) firstById.set(entry.id, i);
    else problems.push(`bottiglie ${first + 1} e ${i + 1}: due foto con lo stesso nome "${entry.id}", cambiane uno`);
  });
  const puffers = entries.flatMap((entry, i) => (entry.pufferfish ? [i + 1] : []));
  if (entries.length > 0 && puffers.length === 0) problems.push("manca il pesce palla: scrivi 'pesce_palla: true' su una bottiglia");
  if (puffers.length > 1) problems.push(`un solo pesce palla: ora sono ${puffers.length} (bottiglie ${puffers.join(", ")})`);
  return problems;
}

export function parseCatalog(text: string): Catalog {
  let raw: unknown;
  try {
    raw = parse(text);
  } catch (e) {
    throw new CatalogError([`il file non è YAML valido: ${e instanceof Error ? e.message : String(e)}`]);
  }
  const parsed = fileSchema.safeParse(raw);
  if (!parsed.success) throw new CatalogError(parsed.error.issues.map(describe));
  const entries = parsed.data.bottiglie.map((e): CatalogEntry => {
    const id = e.foto.replace(/\.[^.]+$/, "").toLowerCase();
    return { id, photo: e.foto, webPhoto: `${WEB_PHOTO_DIR}/${id}.webp`, caption: e.didascalia, pufferfish: e.pesce_palla };
  });
  const problems = crossChecks(entries);
  if (problems.length > 0) throw new CatalogError(problems);
  return entries;
}
