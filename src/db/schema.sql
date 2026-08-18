CREATE TABLE IF NOT EXISTS emails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sender TEXT,
  subject TEXT NOT NULL,
  received_at TEXT,
  raw_body TEXT NOT NULL,
  body_hash TEXT NOT NULL,
  message_id TEXT,
  imap_account TEXT,
  imap_mailbox TEXT,
  imap_uid INTEGER,
  gmail_message_id TEXT,
  gmail_thread_id TEXT,
  parse_status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(sender, subject, received_at, body_hash)
);

CREATE TABLE IF NOT EXISTS imap_sync_state (
  account TEXT NOT NULL,
  mailbox TEXT NOT NULL,
  last_uid INTEGER NOT NULL DEFAULT 0,
  last_scanned_at TEXT,
  PRIMARY KEY (account, mailbox)
);

CREATE TABLE IF NOT EXISTS job_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company TEXT,
  role TEXT,
  status TEXT NOT NULL DEFAULT 'unknown',
  source_email_id INTEGER,
  application_date TEXT,
  last_updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  FOREIGN KEY (source_email_id) REFERENCES emails(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS status_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id INTEGER NOT NULL,
  status TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'system',
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (application_id) REFERENCES job_applications(id) ON DELETE CASCADE
);
