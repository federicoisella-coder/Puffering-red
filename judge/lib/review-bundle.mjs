#!/usr/bin/env node
// Prepara lo stesso materiale per ogni revisore, qualunque modello sia: judge/out/review-bundle.md.
// Uso: node judge/lib/review-bundle.mjs [branch-di-base]   (default: main). File protetto.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { OUT, ROOT, git, gitBase, readJSON } from "./util.mjs";

const base = process.argv[2] || gitBase() || "main";
const branch = git(["rev-parse", "--abbrev-ref", "HEAD"]).trim();
const read = (p) => (existsSync(path.join(ROOT, p)) ? readFileSync(path.join(ROOT, p), "utf8") : `(${p} assente)`);
const section = (title, body) => `\n\n## ${title}\n\n${body.trim()}\n`;
const fence = (lang, body) => `\`\`\`${lang}\n${body.trim()}\n\`\`\``;

const files = git(["diff", "--name-status", base]).trim();
const untracked = git(["ls-files", "--others", "--exclude-standard"]).trim();
const diff = git(["diff", base, "--", ".", ":(exclude)package-lock.json", ":(exclude)map/MAP.md", ":(exclude)VERDICT.md"]).trim();
const mapDelta = git(["diff", base, "--", "map/MAP.yaml"]).trim();

// Scenari toccati: quelli citati nei test cambiati o nelle righe cambiate di SCENARIOS.md
const touchedIds = new Set();
for (const m of (git(["diff", base, "--", "tests", "specs"]) + "\n" + untracked).matchAll(/\bS-\d{3,}\b/g)) touchedIds.add(m[0]);
const scenarios = read("specs/SCENARIOS.md");
const touchedScenarios = scenarios
  .split(/^## /m)
  .slice(1)
  .filter((b) => touchedIds.has(b.match(/^(S-\d+)/)?.[1]))
  .map((b) => "## " + b.trim())
  .join("\n\n");

const pkg = readJSON(path.join(ROOT, "package.json"), {});
const llmDeps = ["@anthropic-ai/sdk", "openai", "ai", "@google/generative-ai", "@google/genai", "langchain", "@langchain/core", "llamaindex"];
const usesLlm = llmDeps.some((d) => d in (pkg.dependencies ?? {})) || /messages\.create|chat\.completions|generateText\(/.test(diff);

let out = `# Materiale per la revisione\n\nBranch \`${branch}\` contro \`${base}\` · ${new Date().toISOString().slice(0, 16).replace("T", " ")}\n`;
out += `\nIl mandato è in \`security/REVIEW_MANDATE.md\`. Scrivi il rapporto in \`judge/out/review-<tuo-nome>.md\`.\n`;
out += section("1 · File toccati", fence("", (files || "(nessuno)") + (untracked ? "\n(non tracciati)\n" + untracked : "")));
out += section("1 · Diff", fence("diff", diff || "(vuoto)"));
out += section("2 · Perimetro dichiarato e domande aperte (intent/CHANGE.md)", read("intent/CHANGE.md"));
out += section("3 · Mappa (map/MAP.yaml)", fence("yaml", read("map/MAP.yaml")));
out += section("3 · Delta della mappa", fence("diff", mapDelta || "(nessun delta)"));
out += section("4 · Threat model", read("security/THREAT_MODEL.md"));
out += section("4 · Divieti", read("security/FORBIDDEN.md"));
if (usesLlm) out += section("4 · Regole AI (il progetto chiama un LLM)", read("security/AI.md").split("## Parte 2")[1] ? "## Parte 2" + read("security/AI.md").split("## Parte 2")[1] : read("security/AI.md"));
out += section("5 · Scenari toccati", touchedScenarios || "(nessuno scenario toccato dal diff)");
out += section("6 · Requisiti", read("intent/REQUIREMENTS.md"));
out += section("6 · Decisioni", read("intent/DECISIONS.md"));
out += section("7 · Ultimo verdetto dei giudici", read("VERDICT.md"));

const target = path.join(OUT, "review-bundle.md");
writeFileSync(target, out);
const lines = out.split("\n").length;
console.log(`judge/out/review-bundle.md scritto: ${lines} righe, ~${Math.round(out.length / 4)} token, ${touchedIds.size} scenari toccati${usesLlm ? ", regole AI incluse" : ""}.`);
