// Le regole del grafo vengono GENERATE da map/MAP.yaml: la mappa è letteralmente la configurazione.
// File protetto. Per cambiare un arco permesso si cambia la mappa, non questo file.
const fs = require("node:fs");
const path = require("node:path");
const YAML = require("yaml");

const map = YAML.parse(fs.readFileSync(path.join(__dirname, "map", "MAP.yaml"), "utf8")) ?? {};
const modules = Object.keys(map.modules ?? {});

const forbidden = [
  {
    name: "no-circular",
    severity: "error",
    comment: "Cicli tra file: ogni modulo deve poter essere capito senza gli altri.",
    from: {},
    to: { circular: true },
  },
  {
    name: "no-orphans",
    severity: "error",
    comment: "File che nessuno importa e che non è un punto di ingresso.",
    from: { orphan: true, pathNot: ["^src/app/main\\.ts$", "\\.d\\.ts$"] },
    to: {},
  },
  {
    name: "tests-do-not-leak-into-src",
    severity: "error",
    comment: "Il codice del prodotto non importa i test.",
    from: { path: "^src/" },
    to: { path: "^tests/" },
  },
];

if (modules.length) {
  forbidden.push({
    name: "map:undeclared-module",
    severity: "error",
    comment: "Una cartella di src/ che non è nella mappa non può importare nulla: prima si dichiara il modulo in map/MAP.yaml.",
    from: { path: `^src/(?!(${modules.join("|")})/)` },
    to: { path: "^src/" },
  });
}

// Incapsulamento: tra moduli si importa solo dall'index.ts del modulo di destinazione.
// Così `surface` nella mappa è un confine reale, non una descrizione.
for (const name of modules) {
  forbidden.push({
    name: "map:encapsulation",
    severity: "error",
    comment: `Un altro modulo importa un file interno di "${name}": si importa solo da src/${name}/index.ts (la superficie pubblica).`,
    from: { path: "^src/", pathNot: `^src/${name}/` },
    to: { path: `^src/${name}/`, pathNot: `^src/${name}/index\\.(ts|tsx|js|mjs)$` },
  });
}

for (const name of modules) {
  const allowed = (map.modules[name] && map.modules[name].allowed_deps) || [];
  const others = modules.filter((m) => m !== name && !allowed.includes(m));
  if (others.length === 0) continue;
  forbidden.push({
    name: `map:${name}`,
    severity: "error",
    comment: `Secondo map/MAP.yaml "${name}" può usare solo: ${allowed.length ? allowed.join(", ") : "nessun altro modulo"}.`,
    from: { path: `^src/${name}/` },
    to: { path: `^src/(${others.join("|")})/` },
  });
}

module.exports = {
  forbidden,
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: { exportsFields: ["exports"], conditionNames: ["import", "require", "node", "default", "types"], mainFields: ["module", "main", "types"] },
    reporterOptions: { text: { highlightFocused: true } },
  },
};
