require("dotenv").config();

const env = {
  port: Number(process.env.PORT || 3000),
  databasePath: process.env.DATABASE_PATH || "./data/job-tracker.sqlite",
  imap: {
    host: process.env.IMAP_HOST || "",
    port: Number(process.env.IMAP_PORT || 993),
    secure: String(process.env.IMAP_SECURE || "true") === "true",
    user: process.env.IMAP_USER || "",
    password: process.env.IMAP_PASSWORD || "",
    mailbox: process.env.IMAP_MAILBOX || "INBOX"
  }
};

module.exports = { env };

