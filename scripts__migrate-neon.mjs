import { readFile } from "node:fs/promises";
import { Client } from "@neondatabase/serverless";

const migrations = [
  "drizzle/0000_storage.sql",
  "drizzle/0001_business.sql",
  "drizzle/0002_operations.sql",
  "drizzle/0003_rack_positions.sql",
  "drizzle/0004_bin_cards.sql",
  "drizzle/0005_account_profile.sql",
  "drizzle/0006_documents.sql",
  "drizzle/0007_login.sql",
  "drizzle/0008_neon_auth.sql",
  "drizzle/0009_platform_admins.sql",
  "drizzle/0010_provider_activation.sql",
  "drizzle/0011_receiving_workflow.sql",
];
const tables = [
  "parcels", "firms", "staff", "stock", "bills", "audit", "quotes",
  "operations", "rack_positions", "bin_cards", "documents", "scan_notes",
  "login_users", "login_sessions", "login_requests", "login_limits", "platform_admins",
  "receiving_requests", "receiving_request_items", "warehouse_inspections",
  "warehouse_inspection_items", "receiving_signatures", "package_assignments",
  "bin_capacities", "notifications",
];

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) throw new Error("Neon did not provide DATABASE_URL.");

function postgresDdl(source) {
  return source
    .replace(/\bINTEGER\b/gi, "BIGINT")
    .replace(/\bCREATE TABLE\s+(?!IF NOT EXISTS\b)/gi, "CREATE TABLE IF NOT EXISTS ")
    .replace(
      /\bCREATE (UNIQUE\s+)?INDEX\s+(?!IF NOT EXISTS\b)/gi,
      (_match, unique = "") => `CREATE ${unique}INDEX IF NOT EXISTS `)
    .replace(/\bADD COLUMN\s+(?!IF NOT EXISTS\b)/gi, "ADD COLUMN IF NOT EXISTS ");
}

const client = new Client({ connectionString });
await client.connect();
try {
  for (const file of migrations) {
    const source = postgresDdl(await readFile(file, "utf8"));
    for (const part of source.split("--> statement-breakpoint")) {
      for (const statement of part.split(";")) {
        if (statement.trim()) await client.query(statement);
      }
    }
    console.log(`Applied ${file}`);
  }
  const legacyIntegers = await client.query(
    "SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = ANY($1::text[]) AND data_type = 'integer'",
    [tables],
  );
  for (const { table_name, column_name } of legacyIntegers.rows) {
    const quote = (value) => `"${String(value).replaceAll('"', '""')}"`;
    await client.query(
      `ALTER TABLE ${quote(table_name)} ALTER COLUMN ${quote(column_name)} TYPE BIGINT`,
    );
  }
  console.log("Neon database schema is ready.");
} finally {
  await client.end();
}
