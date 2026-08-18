const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");
const { env } = require("../config/env");

let db;

function getDb() {
  if (!db) {
    const dbPath = path.resolve(env.databasePath);
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    db = new DatabaseSync(dbPath);
    db.exec("PRAGMA foreign_keys = ON");
  }

  return db;
}

function initializeSchema() {
  const schemaPath = path.join(__dirname, "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf8");
  getDb().exec(schema);

  // CREATE TABLE IF NOT EXISTS does not add columns to an existing database.
  // Keep these small migrations here so older local databases upgrade safely.
  ensureColumn("emails", "message_id", "TEXT");
  ensureColumn("emails", "imap_account", "TEXT");
  ensureColumn("emails", "imap_mailbox", "TEXT");
  ensureColumn("emails", "imap_uid", "INTEGER");
  ensureColumn("emails", "gmail_message_id", "TEXT");
  ensureColumn("emails", "gmail_thread_id", "TEXT");

  getDb().exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_emails_message_id
      ON emails(message_id) WHERE message_id IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_emails_imap_identity
      ON emails(imap_account, imap_mailbox, imap_uid) WHERE imap_uid IS NOT NULL;
  `);
}

function ensureColumn(table, column, type) {
  const columns = getDb().prepare(`PRAGMA table_info(${table})`).all();
  if (!columns.some((entry) => entry.name === column)) {
    getDb().exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
  }
}

module.exports = {
  getDb,
  initializeSchema
};
