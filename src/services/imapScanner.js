const { ImapFlow } = require("imapflow");
const { simpleParser } = require("mailparser");
const { env } = require("../config/env");
const { importRawEmail } = require("./emailImportService");

async function scanInbox() {
  if (!env.imap.host || !env.imap.user || !env.imap.password) {
    const err = new Error("IMAP settings are not configured");
    err.status = 400;
    throw err;
  }

  const client = new ImapFlow({
    host: env.imap.host,
    port: env.imap.port,
    secure: env.imap.secure,
    auth: {
      user: env.imap.user,
      pass: env.imap.password
    }
  });

  const imported = [];

  await client.connect();

  try {
    const lock = await client.getMailboxLock(env.imap.mailbox);

    try {
      for await (const message of client.fetch("1:*", { envelope: true, source: true })) {
        const parsed = await simpleParser(message.source);
        const result = importRawEmail({
          subject: parsed.subject || message.envelope.subject || "",
          sender: parsed.from?.text || "",
          receivedAt: parsed.date ? parsed.date.toISOString() : null,
          body: parsed.text || parsed.html || ""
        });

        imported.push(result);
      }
    } finally {
      lock.release();
    }
  } finally {
    await client.logout();
  }

  return {
    scanned: imported.length,
    imported
  };
}

module.exports = { scanInbox };

