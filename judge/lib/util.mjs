// Utilità condivise dai giudici. File protetto.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import YAML from "yaml";

export const ROOT = process.cwd();
export const OUT = path.join(ROOT, "judge", "out");
mkdirSync(OUT, { recursive: true });

export function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
    ...opts,
  });
  return { code: r.status ?? -1, out: r.stdout ?? "", err: r.stderr ?? "", missing: r.error?.code === "ENOENT" };
}

export function which(bin) {
  const r = spawnSync(process.platform === "win32" ? "where" : "which", [bin], { encoding: "utf8" });
  return r.status === 0;
}

export function readJSON(p, fallback = null) {
  try {
    return JSON.parse(readFileSync(p, "utf8"));
  } catch {
    return fallback;
  }
}

export function writeJSON(p, data) {
  writeFileSync(p, JSON.stringify(data, null, 2) + "\n");
}

export function readMap() {
  const raw = readFileSync(path.join(ROOT, "map", "MAP.yaml"), "utf8");
  const map = YAML.parse(raw) ?? {};
  map.modules ??= {};
  map.budgets ??= {};
  return map;
}

export function listDirs(p) {
  if (!existsSync(p)) return [];
  return readdirSync(p).filter((n) => !n.startsWith(".") && statSync(path.join(p, n)).isDirectory());
}

export function walk(dir, pred = () => true, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const n of readdirSync(dir)) {
    const p = path.join(dir, n);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (n === "node_modules" || n === ".git" || n === "dist" || n === "out") continue;
      walk(p, pred, acc);
    } else if (pred(p)) acc.push(p);
  }
  return acc;
}

export function rel(p) {
  return path.relative(ROOT, p).split(path.sep).join("/");
}

export function sha256File(p) {
  return createHash("sha256").update(readFileSync(p)).digest("hex");
}

export function requirementIds() {
  const p = path.join(ROOT, "intent", "REQUIREMENTS.md");
  if (!existsSync(p)) return { active: new Set(), removed: new Set() };
  const text = readFileSync(p, "utf8");
  const active = new Set();
  const removed = new Set();
  const blocks = text.split(/^## /m).slice(1);
  for (const b of blocks) {
    const id = b.match(/^(R-\d+)/)?.[1];
    if (!id) continue;
    const status = b.match(/^Stato:\s*(\S+)/m)?.[1] ?? "attivo";
    (status === "rimosso" ? removed : active).add(id);
  }
  return { active, removed };
}

export function scenarios() {
  const p = path.join(ROOT, "specs", "SCENARIOS.md");
  if (!existsSync(p)) return [];
  const text = readFileSync(p, "utf8");
  return text
    .split(/^## /m)
    .slice(1)
    .map((b) => {
      const m = b.match(/^(S-\d+)\s*·\s*(.*)$/m);
      if (!m) return null;
      return { id: m[1], title: m[2].trim(), status: b.match(/^Stato:\s*(\S+)/m)?.[1] ?? "attivo" };
    })
    .filter(Boolean);
}

export function gitBase() {
  for (const b of ["main", "master"]) {
    const r = run("git", ["rev-parse", "--verify", "--quiet", b]);
    if (r.code === 0) return b;
  }
  return null;
}

export function git(args) {
  const r = run("git", args);
  return r.code === 0 ? r.out : "";
}

export function countLines(p) {
  return readFileSync(p, "utf8").split("\n").filter((l) => l.trim() !== "").length;
}

export function pct(n, d) {
  return d === 0 ? 0 : Math.round((n / d) * 1000) / 10;
}
