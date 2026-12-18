import fs from "node:fs";
import path from "node:path";
import { Pool, type PoolClient, type PoolConfig, type QueryResult, type QueryResultRow } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var __iqacPgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __iqacSchemaReady: Promise<void> | undefined;
  // eslint-disable-next-line no-var
  var __iqacEnvSig: string | undefined;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS media_assets (
  id SERIAL PRIMARY KEY,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  module_slug TEXT NOT NULL DEFAULT 'general',
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cms_modules (
  module_slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  initialized BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS accreditations (
  id SERIAL PRIMARY KEY,
  label TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Accreditation',
  grade TEXT NOT NULL DEFAULT '',
  asset TEXT NOT NULL,
  media_id INTEGER REFERENCES media_assets(id) ON DELETE SET NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  link_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft')),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_accreditations_status_order
  ON accreditations (status, sort_order, id);

CREATE TABLE IF NOT EXISTS cms_entries (
  id SERIAL PRIMARY KEY,
  module_slug TEXT NOT NULL,
  entry_type TEXT NOT NULL DEFAULT 'item',
  title TEXT NOT NULL DEFAULT '',
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  media_id INTEGER REFERENCES media_assets(id) ON DELETE SET NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cms_entries_module_order
  ON cms_entries (module_slug, status, sort_order, id);

CREATE TABLE IF NOT EXISTS cms_audit_logs (
  id SERIAL PRIMARY KEY,
  module_slug TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_id TEXT,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cms_audit_logs_created
  ON cms_audit_logs (created_at DESC);
`;

function readDotEnvOverrides(): { vars: Record<string, string>; sig: string } {
  const vars: Record<string, string> = {};
  const sigParts: string[] = [];

  for (const filename of [".env", ".env.local"]) {
    const filePath = path.join(process.cwd(), filename);
    try {
      const stat = fs.statSync(filePath);
      sigParts.push(`${filename}:${stat.mtimeMs}`);
      const content = fs.readFileSync(filePath, "utf8");
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) continue;
        const eqIdx = line.indexOf("=");
        if (eqIdx === -1) continue;
        const key = line.slice(0, eqIdx).trim();
        let val = line.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        vars[key] = val;
      }
    } catch {
      // File doesn't exist
    }
  }

  return { vars, sig: sigParts.join("|") };
}

function getDbConfig(overrides: Record<string, string>): PoolConfig {
  const connectionString = overrides.DATABASE_URL ?? process.env.DATABASE_URL;
  const sslEnabled = (overrides.PGSSL ?? process.env.PGSSL) === "true";

  if (connectionString) {
    return {
      connectionString,
      ssl: sslEnabled ? { rejectUnauthorized: false } : undefined,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 2500,
    };
  }

  const password = overrides.PGPASSWORD ?? process.env.PGPASSWORD;
  if (!password) {
    throw new Error(
      "PostgreSQL credentials are not configured. Set DATABASE_URL or PGPASSWORD in .env.",
    );
  }

  return {
    host: overrides.PGHOST ?? process.env.PGHOST ?? "localhost",
    port: Number(overrides.PGPORT ?? process.env.PGPORT ?? 5432),
    user: overrides.PGUSER ?? process.env.PGUSER ?? "postgres",
    password,
    database: overrides.PGDATABASE ?? process.env.PGDATABASE ?? "iqac_cms",
    ssl: sslEnabled ? { rejectUnauthorized: false } : undefined,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 2500,
  };
}

function createPool(overrides: Record<string, string>): Pool {
  return new Pool(getDbConfig(overrides));
}

export function getPool(): Pool {
  const { vars, sig } = readDotEnvOverrides();

  if (globalThis.__iqacPgPool && globalThis.__iqacEnvSig !== sig) {
    const oldPool = globalThis.__iqacPgPool;
    globalThis.__iqacPgPool = undefined;
    globalThis.__iqacSchemaReady = undefined;
    void oldPool.end().catch(() => undefined);
  }

  if (!globalThis.__iqacPgPool) {
    globalThis.__iqacEnvSig = sig;
    globalThis.__iqacPgPool = createPool(vars);
    globalThis.__iqacPgPool.on("error", (err) => {
      console.error("[pg-pool] Unexpected client error:", err.message);
    });
  }
  return globalThis.__iqacPgPool;
}

async function tryAutoCreateDatabase(overrides: Record<string, string>): Promise<void> {
  const cfg = getDbConfig(overrides);
  let targetDb = String(cfg.database ?? "iqac_cms");
  let adminConfig: PoolConfig;

  if (cfg.connectionString) {
    const parsed = new URL(cfg.connectionString);
    targetDb = parsed.pathname.replace(/^\//, "") || "iqac_cms";
    parsed.pathname = "/postgres";
    adminConfig = {
      ...cfg,
      connectionString: parsed.toString(),
    };
  } else {
    adminConfig = {
      ...cfg,
      database: "postgres",
    };
  }

  if (!/^[a-zA-Z0-9_]+$/.test(targetDb) || targetDb === "postgres") {
    return;
  }

  const adminPool = new Pool(adminConfig);
  try {
    const exists = await adminPool.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [targetDb],
    );
    if (exists.rowCount === 0) {
      await adminPool.query(`CREATE DATABASE "${targetDb}"`);
    }
  } finally {
    await adminPool.end().catch(() => undefined);
  }
}

export async function ensureDatabaseSchema(): Promise<void> {
  getPool();
  if (!globalThis.__iqacSchemaReady) {
    globalThis.__iqacSchemaReady = (async () => {
      const pool = getPool();
      try {
        await pool.query(SCHEMA_SQL);
      } catch (err) {
        const pgErr = err as { code?: string };
        if (pgErr?.code === "3D000") {
          const { vars } = readDotEnvOverrides();
          await tryAutoCreateDatabase(vars);
          await pool.query(SCHEMA_SQL);
          return;
        }
        throw err;
      }
    })().catch((err) => {
      globalThis.__iqacSchemaReady = undefined;
      throw err;
    });
  }
  return globalThis.__iqacSchemaReady;
}

export async function dbQuery<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  await ensureDatabaseSchema();
  return getPool().query<T>(text, params);
}

export async function withDbTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  await ensureDatabaseSchema();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function checkDatabaseHealth(): Promise<{
  connected: boolean;
  latencyMs: number | null;
  database: string | null;
  error: string | null;
}> {
  const startedAt = Date.now();
  try {
    await ensureDatabaseSchema();
    const res = await getPool().query<{ db: string }>("SELECT current_database() AS db");
    return {
      connected: true,
      latencyMs: Date.now() - startedAt,
      database: res.rows[0]?.db ?? null,
      error: null,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Database connection failed";
    return {
      connected: false,
      latencyMs: null,
      database: null,
      error: message,
    };
  }
}

export async function logCmsAudit(
  moduleSlug: string,
  action: string,
  summary: string,
  entityId?: string | number | null,
): Promise<void> {
  try {
    await dbQuery(
      `INSERT INTO cms_audit_logs (module_slug, action, entity_id, summary)
       VALUES ($1, $2, $3, $4)`,
      [moduleSlug, action, entityId != null ? String(entityId) : null, summary],
    );
  } catch {
    // Non-fatal: audit log should never break primary operations
  }
}
