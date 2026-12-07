import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import type { Item } from "@/lib/items";

// One table holds everything. Each write is a single statement (one HTTP
// round trip to Neon). The table is created on first use only, so normal
// requests carry no migration cost.

export class ConfigError extends Error {}

type Sql = NeonQueryFunction<false, false>;
let client: Sql | null = null;

function sql(): Sql {
  if (client) return client;
  const url = process.env.DATABASE_URL;
  if (!url) throw new ConfigError("DATABASE_URL is not set. Add your Neon connection string to the environment.");
  client = neon(url);
  return client;
}

const CREATE = `CREATE TABLE IF NOT EXISTS items (id text PRIMARY KEY, kind text NOT NULL, data jsonb NOT NULL)`;

async function withTable<T>(fn: (db: Sql) => Promise<T>): Promise<T> {
  try {
    return await fn(sql());
  } catch (e) {
    if ((e as { code?: string }).code !== "42P01") throw e; // 42P01 = table does not exist
    await sql().query(CREATE);
    return fn(sql());
  }
}

const UPSERT = `INSERT INTO items (id, kind, data)
  SELECT id, kind, data FROM jsonb_to_recordset($1::jsonb) AS x(id text, kind text, data jsonb)
  ON CONFLICT (id) DO UPDATE SET kind = EXCLUDED.kind, data = EXCLUDED.data`;

export function loadItems(): Promise<Item[]> {
  return withTable((db) => db.query(`SELECT id, kind, data FROM items`) as unknown as Promise<Item[]>);
}

export async function saveItems(put: Item[], del: string[]): Promise<void> {
  await withTable((db) =>
    db.query(
      `WITH gone AS (DELETE FROM items WHERE id IN (SELECT jsonb_array_elements_text($2::jsonb))) ${UPSERT}`,
      [JSON.stringify(put), JSON.stringify(del)],
    ),
  );
}

/**
 * Claims the one-time sample seeding. Returns true only for the first caller,
 * so concurrent first loads (two tabs, React dev double-mount) can't both seed.
 */
export async function claimSeed(): Promise<boolean> {
  const rows = (await withTable((db) =>
    db.query(
      `INSERT INTO items (id, kind, data) VALUES ('meta', 'meta', '{"seeded": true}'::jsonb)
       ON CONFLICT (id) DO NOTHING RETURNING id`,
    ),
  )) as unknown[];
  return rows.length === 1;
}

export async function replaceItems(items: Item[]): Promise<void> {
  await withTable((db) => db.transaction([db.query(`DELETE FROM items`), db.query(UPSERT, [JSON.stringify(items)])]));
}

/** Test hook: swap in another client with the same query/transaction API. */
export function __setClientForTests(c: unknown) {
  client = c as Sql;
}
