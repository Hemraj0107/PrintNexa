const initSqlJs = require("sql.js");
const fs = require("fs");
const path = require("path");

const databasePath = path.join(__dirname, "..", "database", "printnexa.db");
let db;

async function initializeDatabase() {
  const SQL = await initSqlJs();
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });

  if (fs.existsSync(databasePath)) {
    db = new SQL.Database(fs.readFileSync(databasePath));
  } else {
    db = new SQL.Database();
  }

  db.run("PRAGMA foreign_keys = ON");
  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      customer_phone TEXT,
      original_name TEXT NOT NULL,
      stored_name TEXT NOT NULL,
      pages TEXT NOT NULL,
      page_count INTEGER NOT NULL,
      copies INTEGER NOT NULL,
      colour TEXT NOT NULL,
      sides TEXT NOT NULL,
      price_per_side REAL NOT NULL,
      total_amount REAL NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'demo_paid',
      print_status TEXT NOT NULL DEFAULT 'queued',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Additive schema migration for PDF, photo and photo-sheet orders.
  const existingColumns = db.exec("PRAGMA table_info(orders)")[0]?.values.map(row => row[1]) || [];
  for (const [name, type, defaultSql] of [
    ["order_type", "TEXT", "'pdf'"],
    ["paper_size", "TEXT", "'standard'"],
    ["photo_count", "INTEGER", "1"]
  ]) {
    if (!existingColumns.includes(name)) db.run(`ALTER TABLE orders ADD COLUMN ${name} ${type} NOT NULL DEFAULT ${defaultSql}`);
  }

  persistDatabase();
  return db;
}

function getDatabase() {
  if (!db) throw new Error("Database has not been initialized");
  return db;
}

function persistDatabase() {
  if (!db) return;
  const data = db.export();
  fs.writeFileSync(databasePath, Buffer.from(data));
}

function all(sql, params = []) {
  const database = getDatabase();
  const stmt = database.prepare(sql);
  try {
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    return rows;
  } finally {
    stmt.free();
  }
}

function one(sql, params = []) {
  return all(sql, params)[0] || null;
}

function run(sql, params = []) {
  const database = getDatabase();
  database.run(sql, params);
  const id = one("SELECT last_insert_rowid() AS id");
  persistDatabase();
  return id ? id.id : null;
}

module.exports = { initializeDatabase, getDatabase, persistDatabase, all, one, run };
