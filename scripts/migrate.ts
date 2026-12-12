import mysql from 'mysql2/promise';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDatabaseCredentials } from '../src/server/db/config';

const here = fileURLToPath(new URL('.', import.meta.url));
const migrationPath = join(here, '../src/server/db/migrations/0001_initial_schema.sql');

async function main() {
  const connection = await mysql.createConnection({
    ...getDatabaseCredentials(),
    ssl: process.env.MYSQL_SSL === 'false' ? undefined : { rejectUnauthorized: false },
    multipleStatements: false,
  });

  try {
    await connection.query(`CREATE TABLE IF NOT EXISTS _transvora_migrations (
      id varchar(100) NOT NULL PRIMARY KEY,
      applied_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

    const [rows] = await connection.query(
      'SELECT id FROM _transvora_migrations WHERE id = ? LIMIT 1',
      ['0001_initial_schema']
    );
    if (Array.isArray(rows) && rows.length > 0) {
      console.log('Database schema migration 0001 already applied.');
      return;
    }

    const sql = await readFile(migrationPath, 'utf8');
    const statements = sql.split(/;\\s*(?:\\r?\\n|$)/).map((part) => part.trim()).filter(Boolean);
    for (const statement of statements) await connection.query(statement);
    await connection.query('INSERT INTO _transvora_migrations (id) VALUES (?)', ['0001_initial_schema']);
    console.log(`Applied ${statements.length} TRANSVORA database schema statements.`);
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error('TRANSVORA database migration failed:', error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
