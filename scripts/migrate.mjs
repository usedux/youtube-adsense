// Aplica db/schema.sql no banco apontado por DATABASE_URL.
// Uso: DATABASE_URL=... npm run db:migrate   (ou com .env.local carregado: node --env-file=.env.local scripts/migrate.mjs)
import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Defina DATABASE_URL antes de rodar a migração.");
  process.exit(1);
}

const sql = neon(url);
const schema = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
const statements = schema
  .split(/;\s*$/m)
  .map((s) => s.replace(/--.*$/gm, "").trim())
  .filter(Boolean);

for (const stmt of statements) {
  await sql.query(stmt);
}
console.log(`Migração aplicada: ${statements.length} comandos.`);
