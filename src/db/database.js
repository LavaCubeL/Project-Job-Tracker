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
}

module.exports = {
  getDb,
  initializeSchema
};

