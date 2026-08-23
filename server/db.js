const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'pincodes.db');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS pincodes (
    code TEXT PRIMARY KEY,
    areas TEXT NOT NULL,   -- JSON-encoded array of area names
    zone  TEXT NOT NULL    -- central | north | south | east | west
  );

  CREATE TABLE IF NOT EXISTS favorites (
    code TEXT PRIMARY KEY,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (code) REFERENCES pincodes(code) ON DELETE CASCADE
  );
`);

function seedIfEmpty() {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM pincodes').get();
  if (count > 0) return;

  const seedPath = path.join(__dirname, 'data', 'pincodes.seed.json');
  const seed = JSON.parse(fs.readFileSync(seedPath, 'utf-8'));

  const insert = db.prepare('INSERT INTO pincodes (code, areas, zone) VALUES (?, ?, ?)');
  db.exec('BEGIN');
  try {
    for (const entry of seed) {
      insert.run(entry.code, JSON.stringify(entry.areas), entry.zone);
    }
    db.exec('COMMIT');
    console.log(`[db] seeded ${seed.length} pincodes into ${DB_PATH}`);
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

seedIfEmpty();

module.exports = db;
