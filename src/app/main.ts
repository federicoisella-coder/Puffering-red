// Module "app": entry point. Reads config, composes modules, runs. Nobody imports this file.
import { loadEnv } from "../config/env.js";
import { greet } from "../domain/greeting.js";

function main(): void {
  const env = loadEnv();
  const name = process.argv[2] ?? "world";
  console.log(`${greet(name)} (env: ${env.NODE_ENV}, port: ${env.PORT})`);
}

main();
