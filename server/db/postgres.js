import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATABASE_URL = process.env.DATABASE_URL || '';

export const pool = DATABASE_URL
  ? new Pool({
      connectionString: DATABASE_URL,
      ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : false,
      max: Number(process.env.PG_POOL_MAX || 20),
      idleTimeoutMillis: Number(process.env.PG_IDLE_TIMEOUT_MS || 30000),
      connectionTimeoutMillis: Number(process.env.PG_CONN_TIMEOUT_MS || 5000),
    })
  : null;

export async function closePostgresPool() {
  if (pool) {
    await pool.end();
  }
}

export async function initPostgresSchema() {
  if (!pool) return { connected: false, reason: 'DATABASE_URL not set; using local JSON store.' };
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf-8');
  await pool.query(sql);
  return { connected: true };
}

export async function checkPostgresHealth() {
  if (!pool) return { connected: false };
  const res = await pool.query('SELECT NOW() AS now');
  return { connected: true, serverTime: res.rows[0]?.now };
}
