import postgres from "postgres";

let client: postgres.Sql | undefined;
let ready: Promise<unknown> | undefined;

async function createTables(sql: postgres.Sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS signups (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      lang TEXT NOT NULL,
      distance INTEGER,
      source TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;
  // For a database made by the first version of this page, which had no distances.
  await sql`ALTER TABLE signups ADD COLUMN IF NOT EXISTS distance INTEGER`;
  await sql`
    CREATE TABLE IF NOT EXISTS signup_rate (
      key TEXT PRIMARY KEY,
      hits INTEGER NOT NULL DEFAULT 1,
      expires_at TIMESTAMPTZ NOT NULL
    )`;
}

/** The database, with its two tables made on first use. */
export async function db() {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Connect a Postgres database in Vercel.");
  // prepare: false is needed for the pooled address that Neon gives.
  client ??= postgres(url, { prepare: false, max: 3, idle_timeout: 20, onnotice: () => undefined });
  const sql = client;
  ready ??= createTables(sql).catch((error) => {
    ready = undefined; // try again on the next request
    throw error;
  });
  await ready;
  return sql;
}
