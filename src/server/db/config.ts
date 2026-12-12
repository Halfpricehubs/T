/**
 * Railway/Airo-compatible MySQL configuration.
 * Railway injects MYSQLHOST, MYSQLPORT, MYSQLUSER, MYSQLPASSWORD and MYSQLDATABASE
 * when this service references a Railway MySQL service.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { env } from 'node:process';

export interface DatabaseCredentials {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

function fromUrl(value: string): DatabaseCredentials {
  const url = new URL(value);
  return {
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, '')),
  };
}

export function getDatabaseCredentials(): DatabaseCredentials {
  const url = env.DATABASE_URL || env.MYSQL_URL;
  if (url) {
    const parsed = fromUrl(url);
    if (parsed.host && parsed.user && parsed.database) return parsed;
  }

  const host = env.MYSQLHOST || env.DB_HOST;
  const port = env.MYSQLPORT || env.DB_PORT;
  const user = env.MYSQLUSER || env.DB_USER;
  const password = env.MYSQLPASSWORD || env.DB_PASS || env.DB_PASSWORD;
  const database = env.MYSQLDATABASE || env.MYSQL_DATABASE || env.DB_NAME;

  if (host && port && user && password && database) {
    return { host, port: Number.parseInt(port, 10), user, password, database };
  }

  // Backward compatibility for the original Airo runtime.
  const configPath = join(env.NOMAD_TASK_DIR || '/local', 'config.json');
  if (existsSync(configPath)) {
    const config = JSON.parse(readFileSync(configPath, 'utf-8'));
    const db = config.DATABASE?.VALUE;
    if (db?.HOST && db?.PORT && db?.USERNAME && db?.PASSWORD && db?.NAME) {
      return {
        host: db.HOST,
        port: Number.parseInt(String(db.PORT), 10),
        user: db.USERNAME,
        password: db.PASSWORD,
        database: db.NAME,
      };
    }
  }

  throw new Error(
    'Database configuration missing. Set DATABASE_URL or MYSQLHOST, MYSQLPORT, MYSQLUSER, MYSQLPASSWORD and MYSQLDATABASE.'
  );
}
