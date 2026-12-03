import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const rootDir = process.cwd();
const dbPath = path.join(rootDir, 'backend', 'data', 'agricom.sqlite');
const backupsDir = path.join(rootDir, 'backups');

if (!fs.existsSync(dbPath)) {
  console.error('Banco SQLite não encontrado em:', dbPath);
  process.exit(1);
}

fs.mkdirSync(backupsDir, { recursive: true });

const now = new Date();
const stamp = [
  now.getFullYear(),
  String(now.getMonth() + 1).padStart(2, '0'),
  String(now.getDate()).padStart(2, '0'),
].join('-') +
  '_' +
  [
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0'),
  ].join('-');

const destPath = path.join(backupsDir, `agricom-${stamp}.sqlite`);
const escapedDest = destPath.replace(/'/g, "''");

const db = new DatabaseSync(dbPath);
try {
  db.exec(`VACUUM INTO '${escapedDest}'`);
  const stat = fs.statSync(destPath);
  console.log(`Backup criado com sucesso: ${destPath} (${stat.size} bytes)`);
} finally {
  db.close();
}
