require("dotenv").config();

function positiveInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

const env = {
  host: process.env.HOST || "127.0.0.1",
  port: Number(process.env.PORT || 3000),
  databasePath: process.env.DATABASE_PATH || "./data/job-tracker.sqlite",
  imap: {
    host: process.env.IMAP_HOST || "imap.gmail.com",
    port: positiveInteger(process.env.IMAP_PORT, 993),
    secure: String(process.env.IMAP_SECURE || "true") === "true",
    user: process.env.IMAP_USER || "",
    password: process.env.IMAP_PASSWORD || "",
    mailbox: process.env.IMAP_MAILBOX || "INBOX",
    maxMessages: positiveInteger(process.env.IMAP_MAX_MESSAGES, 100),
    lookbackDays: positiveInteger(process.env.IMAP_LOOKBACK_DAYS, 30)
  }
};

module.exports = { env };
