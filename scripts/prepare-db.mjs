// Picks the Prisma database provider from DATABASE_URL, so the same repository runs on
// SQLite locally (file:./dev.db) and PostgreSQL when deployed (postgres:// or postgresql://).
// Runs automatically before install/build/setup. Safe to run repeatedly.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

// fileURLToPath (not .pathname) so folders with spaces or non-ASCII characters work on macOS, Windows and Linux
const schemaPath = process.argv[2] || fileURLToPath(new URL("../prisma/schema.prisma", import.meta.url));

function databaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envFile = fileURLToPath(new URL("../.env", import.meta.url));
  if (existsSync(envFile)) {
    const m = readFileSync(envFile, "utf8").match(/^\s*DATABASE_URL\s*=\s*"?([^"\r\n]+)"?/m);
    if (m) return m[1];
  }
  return "file:./dev.db";
}

const url = databaseUrl();
const provider = /^postgres(ql)?:\/\//i.test(url) ? "postgresql" : "sqlite";
const schema = readFileSync(schemaPath, "utf8");
const next = schema.replace(/(datasource\s+db\s*\{[^}]*?provider\s*=\s*)"(sqlite|postgresql)"/, `$1"${provider}"`);
if (next !== schema) {
  writeFileSync(schemaPath, next);
  console.log(`[prepare-db] database provider set to ${provider}`);
}
