import mysql from 'mysql2/promise';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

function getDatabaseCredentials() {
  const connectionUrl = process.env.DATABASE_URL || process.env.MYSQL_URL;
  if (connectionUrl) {
    const url = new URL(connectionUrl);
    return {
      host: url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: decodeURIComponent(url.pathname.replace(/^\//, '')),
    };
  }

  const host = process.env.MYSQLHOST || process.env.DB_HOST;
  const port = process.env.MYSQLPORT || process.env.DB_PORT;
  const user = process.env.MYSQLUSER || process.env.DB_USER;
  const password = process.env.MYSQLPASSWORD || process.env.DB_PASS || process.env.DB_PASSWORD;
  const database = process.env.MYSQLDATABASE || process.env.MYSQL_DATABASE || process.env.DB_NAME;
  if (host && port && user && password && database) {
    return { host, port: Number.parseInt(port, 10), user, password, database };
  }

  const configPath = join(process.env.NOMAD_TASK_DIR || '/local', 'config.json');
  if (existsSync(configPath)) {
    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    const db = config.DATABASE?.VALUE;
    if (db?.HOST && db?.PORT && db?.USERNAME && db?.PASSWORD && db?.NAME) {
      return { host: db.HOST, port: Number.parseInt(String(db.PORT), 10), user: db.USERNAME, password: db.PASSWORD, database: db.NAME };
    }
  }
  throw new Error('Database configuration missing: configure Railway MySQL variables.');
}

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const migrationPath = join(root, 'src/server/db/migrations/0001_initial_schema.sql');

async function main() {
  const connection = await mysql.createConnection({
    ...getDatabaseCredentials(),
    ssl: process.env.MYSQL_SSL === 'false' ? undefined : { rejectUnauthorized: false },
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
      await connection.query(`CREATE TABLE IF NOT EXISTS support_messages (
        id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
        name varchar(255) NOT NULL,
        email varchar(255) NOT NULL,
        subject varchar(255) NOT NULL,
        message text NOT NULL,
        status varchar(20) NOT NULL DEFAULT 'unread',
        admin_reply text NULL,
        replied_at timestamp NULL,
        created_at timestamp DEFAULT CURRENT_TIMESTAMP,
        KEY idx_support_messages_status_created (status, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
      return;
    }

    const sql = await readFile(migrationPath, 'utf8');
    const statements = sql.split(/;\s*(?:\r?\n|$)/).map((part) => part.trim()).filter(Boolean);
    for (const statement of statements) await connection.query(statement);


    await connection.query(`CREATE TABLE IF NOT EXISTS support_messages (
      id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name varchar(255) NOT NULL,
      email varchar(255) NOT NULL,
      subject varchar(255) NOT NULL,
      message text NOT NULL,
      status varchar(20) NOT NULL DEFAULT 'unread',
      admin_reply text NULL,
      replied_at timestamp NULL,
      created_at timestamp DEFAULT CURRENT_TIMESTAMP,
      KEY idx_support_messages_status_created (status, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

    for (const [name, statement] of [
      ['audit_logs_no_update', "CREATE TRIGGER audit_logs_no_update BEFORE UPDATE ON audit_logs FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is append-only'"],
      ['audit_logs_no_delete', "CREATE TRIGGER audit_logs_no_delete BEFORE DELETE ON audit_logs FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is append-only'"],
    ]) {
      const [triggerRows] = await connection.query(
        'SELECT TRIGGER_NAME FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA = DATABASE() AND TRIGGER_NAME = ?',
        [name]
      );
      if (Array.isArray(triggerRows) && triggerRows.length === 0) await connection.query(statement);
    }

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
