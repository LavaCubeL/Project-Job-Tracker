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
    const result = getDb()
      .prepare(`
        INSERT INTO job_applications (company, role, status, source_email_id, application_date, notes)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(
        parsed.company,
        parsed.role,
        parsed.status,
        emailId,
        parsed.applicationDate,
        parsed.nextAction ? `Next action: ${parsed.nextAction}` : null
      );

    getDb()
      .prepare("INSERT INTO status_history (application_id, status, source, notes) VALUES (?, ?, ?, ?)")
      .run(result.lastInsertRowid, parsed.status, "email_parser", "Created from imported email");

    application = getDb()
      .prepare("SELECT * FROM job_applications WHERE id = ?")
      .get(result.lastInsertRowid);
  }

  return {
    created,
    emailId,
    parsed,
    application
  };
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
