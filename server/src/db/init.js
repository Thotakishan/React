import Database from 'better-sqlite3';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '..', '..', 'data', 'supplychain.db');

export function getDb() {
  const dataDir = path.join(__dirname, '..', '..', 'data');
  if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });
  return new Database(dbPath);
}

export function initDb() {
  const dataDir = path.join(__dirname, '..', '..', 'data');
  if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });
  const db = getDb();
  const schema = readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
  db.exec(schema);
  db.close();
  console.log('Database initialized at', dbPath);
}

if (process.argv[1]?.endsWith('init.js')) {
  initDb();
}
