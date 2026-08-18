const { getDb, initializeSchema } = require("../db/database");
const { parseJobEmail } = require("./emailParser");
const { hashText } = require("../utils/hash");

function importRawEmail(input) {
  initializeSchema();

  const subject = String(input.subject || "").trim();
  const sender = String(input.sender || "").trim() || null;
  const receivedAt = input.receivedAt || input.received_at || new Date().toISOString();
  const rawBody = String(input.body || input.rawBody || "").trim();
  const messageId = cleanOptional(input.messageId);
  const imapAccount = cleanOptional(input.imapAccount);
  const imapMailbox = cleanOptional(input.imapMailbox);
  const imapUid = Number.isInteger(input.imapUid) ? input.imapUid : null;
  const gmailMessageId = cleanOptional(input.gmailMessageId);
  const gmailThreadId = cleanOptional(input.gmailThreadId);

  if (!subject || !rawBody) {
    const err = new Error("subject and body are required");
    err.status = 400;
    throw err;
  }

  const bodyHash = hashText(rawBody);
  const parsed = parseJobEmail({ subject, sender, body: rawBody, receivedAt });
  const parseStatus = parsed.isJobRelated ? "parsed" : "ignored";

  const insertEmail = getDb().prepare(`
    INSERT OR IGNORE INTO emails (
      sender, subject, received_at, raw_body, body_hash, message_id,
      imap_account, imap_mailbox, imap_uid, gmail_message_id,
      gmail_thread_id, parse_status
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const emailResult = insertEmail.run(
    sender,
    subject,
    receivedAt,
    rawBody,
    bodyHash,
    messageId,
    imapAccount,
    imapMailbox,
    imapUid,
    gmailMessageId,
    gmailThreadId,
    parseStatus
  );
  const created = emailResult.changes > 0;
  const emailId = created
    ? emailResult.lastInsertRowid
    : findExistingEmail({
        sender,
        subject,
        receivedAt,
        bodyHash,
        messageId,
        imapAccount,
        imapMailbox,
        imapUid
      }).id;

  let application = null;

  if (created && parsed.isJobRelated) {
    application = upsertApplicationFromEmail(parsed, emailId);
  }

  return {
    created,
    emailId,
    parsed,
    application
  };
}

function upsertApplicationFromEmail(parsed, emailId) {
  const db = getDb();
  const existing = findMatchingApplication(parsed);
  const notes = parsed.nextAction ? `Next action: ${parsed.nextAction}` : null;

  if (existing) {
    db.prepare(`
      UPDATE job_applications
      SET status = ?, role = COALESCE(role, ?), source_email_id = ?,
          notes = COALESCE(?, notes), last_updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(parsed.status, parsed.role, emailId, notes, existing.id);

    if (existing.status !== parsed.status) {
      db.prepare("INSERT INTO status_history (application_id, status, source, notes) VALUES (?, ?, ?, ?)")
        .run(existing.id, parsed.status, "email_parser", `Updated from imported email ${emailId}`);
    }

    return db.prepare("SELECT * FROM job_applications WHERE id = ?").get(existing.id);
  }

  const result = db.prepare(`
    INSERT INTO job_applications (company, role, status, source_email_id, application_date, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(parsed.company, parsed.role, parsed.status, emailId, parsed.applicationDate, notes);

  db.prepare("INSERT INTO status_history (application_id, status, source, notes) VALUES (?, ?, ?, ?)")
    .run(result.lastInsertRowid, parsed.status, "email_parser", "Created from imported email");

  return db.prepare("SELECT * FROM job_applications WHERE id = ?").get(result.lastInsertRowid);
}

function findMatchingApplication(parsed) {
  if (!parsed.company) return null;

  const company = normalize(parsed.company);
  const role = normalize(parsed.role);
  const candidates = getDb().prepare(`
    SELECT * FROM job_applications
    WHERE status != 'rejected'
    ORDER BY datetime(application_date) DESC, id DESC
  `).all().filter((application) => normalize(application.company) === company);

  if (role) {
    return candidates.find((application) => normalize(application.role) === role) || null;
  }

  // Without a role, only reconcile when the company identifies one active row.
  return candidates.length === 1 ? candidates[0] : null;
}

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function findExistingEmail({ sender, subject, receivedAt, bodyHash, messageId, imapAccount, imapMailbox, imapUid }) {
  if (messageId) {
    const byMessageId = getDb().prepare("SELECT id FROM emails WHERE message_id = ?").get(messageId);
    if (byMessageId) return byMessageId;
  }

  if (imapAccount && imapMailbox && imapUid !== null) {
    const byUid = getDb()
      .prepare("SELECT id FROM emails WHERE imap_account = ? AND imap_mailbox = ? AND imap_uid = ?")
      .get(imapAccount, imapMailbox, imapUid);
    if (byUid) return byUid;
  }

  return getDb()
    .prepare("SELECT id FROM emails WHERE sender IS ? AND subject = ? AND received_at = ? AND body_hash = ?")
    .get(sender, subject, receivedAt, bodyHash);
}

function cleanOptional(value) {
  const cleaned = String(value || "").trim();
  return cleaned || null;
}

module.exports = { importRawEmail };
