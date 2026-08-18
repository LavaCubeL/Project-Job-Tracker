const { importRawEmail } = require("../services/emailImportService");
const { scanInbox, testConnection } = require("../services/imapScanner");
const { getDb } = require("../db/database");

function importEmail(req, res, next) {
  try {
    const result = importRawEmail(req.body);
    res.status(result.created ? 201 : 200).json(result);
  } catch (err) {
    next(err);
  }
}

function scanEmails(_req, res, next) {
  scanInbox()
    .then((result) => res.json(result))
    .catch(next);
}

function testImapConnection(_req, res, next) {
  testConnection()
    .then((result) => res.json(result))
    .catch(next);
}

function listEmails(_req, res, next) {
  try {
    const rows = getDb()
      .prepare("SELECT id, sender, subject, received_at, parse_status, created_at FROM emails ORDER BY created_at DESC")
      .all();

    res.json({ emails: rows });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  importEmail,
  listEmails,
  scanEmails,
  testImapConnection
};
