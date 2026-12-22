import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from './postgres.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

export async function runMigrations(direction = 'up') {
  if (!pool) {
    return { ok: false, reason: 'DATABASE_URL not set' };
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) UNIQUE NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const files = fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(`.${direction}.sql`));
  files.sort((a, b) => (direction === 'up' ? a.localeCompare(b) : b.localeCompare(a)));

  const executed = [];
  for (const file of files) {
    const baseName = file.replace(/\.(up|down)\.sql$/, '');
    const { rows } = await pool.query('SELECT 1 FROM schema_migrations WHERE name = $1', [baseName]);

    if (direction === 'up' && rows.length === 0) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf-8');
      await pool.query('BEGIN');
      try {
        await pool.query(sql);
        await pool.query('INSERT INTO schema_migrations (name) VALUES ($1)', [baseName]);
        await pool.query('COMMIT');
        executed.push(file);
      } catch (err) {
        await pool.query('ROLLBACK');
        throw err;
      }
    } else if (direction === 'down' && rows.length > 0) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf-8');
      await pool.query('BEGIN');
      try {
        await pool.query(sql);
        await pool.query('DELETE FROM schema_migrations WHERE name = $1', [baseName]);
        await pool.query('COMMIT');
        executed.push(file);
      } catch (err) {
        await pool.query('ROLLBACK');
        throw err;
      }
    }
  }

  return { ok: true, direction, executed };
}

if (process.argv[1] && process.argv[1].endsWith('migrate.js')) {
  const dir = process.argv[2] === 'down' ? 'down' : 'up';
  runMigrations(dir)
    .then((res) => {
      console.log('Migration result:', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}
