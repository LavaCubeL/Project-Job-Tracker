const { ImapFlow } = require("imapflow");
const { simpleParser } = require("mailparser");
const { env } = require("../config/env");
const { importRawEmail } = require("./emailImportService");
const { getDb, initializeSchema } = require("../db/database");

async function scanInbox(options = {}) {
  validateConfiguration();
  initializeSchema();

  const client = createClient(options.ImapFlowClass || ImapFlow);
  const importEmail = options.importEmail || importRawEmail;
  const parseMessage = options.parseMessage || simpleParser;
  const imported = [];

  await client.connect();

  try {
    const lock = await client.getMailboxLock(env.imap.mailbox, { readOnly: true });

    try {
      const lastUid = getLastUid();
      const since = new Date(Date.now() - env.imap.lookbackDays * 24 * 60 * 60 * 1000);
      const found = (await client.search({ since }, { uid: true })) || [];
      const newer = found.filter((uid) => uid > lastUid).sort((a, b) => a - b);
      const candidates = lastUid === 0
        ? newer.slice(-env.imap.maxMessages)
        : newer.slice(0, env.imap.maxMessages);

      if (candidates.length > 0) {
        for await (const message of client.fetch(
          candidates,
          { envelope: true, internalDate: true, source: true, threadId: true },
          { uid: true }
        )) {
          const parsed = await parseMessage(message.source);
          const result = importEmail({
            // Real inbox messages can omit a subject or readable body. Keep
            // their remaining content so one such message cannot stop syncing.
            subject: String(parsed.subject || "").trim()
              || String(message.envelope?.subject || "").trim()
              || "(No subject)",
            sender: parsed.from?.text || formatSender(message.envelope?.from),
            receivedAt: toIsoDate(parsed.date || message.internalDate),
            body: String(parsed.text || "").trim()
              || String(parsed.html || "").trim()
              || "(No text content)",
            messageId: parsed.messageId || message.envelope?.messageId || null,
            imapAccount: env.imap.user,
            imapMailbox: env.imap.mailbox,
            imapUid: message.uid,
            gmailMessageId: message.emailId || null,
            gmailThreadId: message.threadId || null
          });

          imported.push(result);
          saveLastUid(message.uid);
        }
      } else {
        touchSyncState(lastUid);
      }

      return {
        found: found.length,
        scanned: candidates.length,
        created: imported.filter((result) => result.created).length,
        lastUid: candidates.at(-1) || lastUid,
        hasMore: newer.length > candidates.length,
        imported
      };
    } finally {
      lock.release();
    }
  } finally {
    await client.logout();
  }
}

async function testConnection(options = {}) {
  validateConfiguration();
  const client = createClient(options.ImapFlowClass || ImapFlow);

  await client.connect();
  try {
    const lock = await client.getMailboxLock(env.imap.mailbox, { readOnly: true });
    lock.release();
    return { connected: true, host: env.imap.host, mailbox: env.imap.mailbox };
  } finally {
    await client.logout();
  }
}

function createClient(ImapFlowClass) {
  return new ImapFlowClass({
    host: env.imap.host,
    port: env.imap.port,
    secure: env.imap.secure,
    auth: {
      user: env.imap.user,
      pass: env.imap.password
    },
    logger: false
  });
}

function validateConfiguration() {
  if (!env.imap.host || !env.imap.user || !env.imap.password) {
    const err = new Error("Gmail IMAP settings are not configured. Set IMAP_USER and IMAP_PASSWORD in .env.");
    err.status = 400;
    throw err;
  }
}

function getLastUid() {
  const row = getDb()
    .prepare("SELECT last_uid FROM imap_sync_state WHERE account = ? AND mailbox = ?")
    .get(env.imap.user, env.imap.mailbox);
  return row ? row.last_uid : 0;
}

function saveLastUid(uid) {
  getDb().prepare(`
    INSERT INTO imap_sync_state (account, mailbox, last_uid, last_scanned_at)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(account, mailbox) DO UPDATE SET
      last_uid = MAX(last_uid, excluded.last_uid),
      last_scanned_at = CURRENT_TIMESTAMP
  `).run(env.imap.user, env.imap.mailbox, uid);
}

function touchSyncState(uid) {
  saveLastUid(uid || 0);
}

function formatSender(from = []) {
  return from.map((entry) => entry.address || entry.name).filter(Boolean).join(", ");
}

function toIsoDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

module.exports = { scanInbox, testConnection };
