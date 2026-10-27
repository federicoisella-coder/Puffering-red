#!/usr/bin/env node
// Hook PostToolUse di Claude Code: registro di ciò che il modello ha fatto (OWASP: "keep audit trails").
// Una riga JSON per comando eseguito o file scritto, in ~/.judge-audit/<progetto>.jsonl: fuori dal repo, così sopravvive
// ai workspace di Conductor e non entra nei commit. Niente output dei comandi (potrebbero contenere segreti):
// solo cosa è stato chiesto, dove, quando, e se è andato a buon fine. /garden lo riassume; /spiega audit lo spiega.
// Esce sempre 0: un registro non deve mai bloccare il lavoro. File protetto.
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

export function auditPath(root) {
  let project = path.basename(root);
  try {
    project = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")).name || project;
  } catch {
    /* senza package.json si usa il nome della cartella */
  }
  const dir = path.join(os.homedir(), ".judge-audit");
  mkdirSync(dir, { recursive: true });
  return path.join(dir, `${project.replace(/[^\w.-]+/g, "_")}.jsonl`);
}

export function record(root, entry) {
  try {
    appendFileSync(auditPath(root), JSON.stringify({ ts: new Date().toISOString(), ...entry }) + "\n");
  } catch {
    /* mai bloccare */
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  let payload = {};
  try {
    payload = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    process.exit(0);
  }
  const root = process.env.CLAUDE_PROJECT_DIR ?? payload.cwd ?? process.cwd();
  const tool = payload.tool_name ?? "";
  const input = payload.tool_input ?? {};
  const resp = payload.tool_response ?? {};
  const base = { session: (payload.session_id ?? "").slice(0, 8), cwd: path.relative(os.homedir(), payload.cwd ?? root), tool, mode: payload.permission_mode ?? "" };
  if (tool === "Bash") {
    const cmd = String(input.command ?? "");
    record(root, { ...base, command: cmd.slice(0, 500), ok: !(resp.is_error ?? resp.interrupted ?? false) });
  } else if (tool === "Edit" || tool === "Write") {
    record(root, { ...base, file: path.relative(root, String(input.file_path ?? "")) });
  }
  process.exit(0);
}
