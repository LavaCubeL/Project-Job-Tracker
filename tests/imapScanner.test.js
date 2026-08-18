const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { after, before, test } = require("node:test");

const testDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "job-tracker-imap-"));
process.env.DATABASE_PATH = path.join(testDirectory, "test.sqlite");
process.env.IMAP_HOST = "imap.gmail.com";
process.env.IMAP_USER = "tracker-test@gmail.com";
process.env.IMAP_PASSWORD = "test-app-password";
process.env.IMAP_MAX_MESSAGES = "2";
process.env.IMAP_LOOKBACK_DAYS = "30";

const { getDb } = require("../src/db/database");
const { importRawEmail } = require("../src/services/emailImportService");
const { scanInbox, testConnection } = require("../src/services/imapScanner");

class MockImapFlow {
  static searchResults = [];
  static instances = [];

  constructor(configuration) {
    this.configuration = configuration;
    this.fetchRanges = [];
    this.lockOptions = [];
    this.connected = false;
    this.loggedOut = false;
    MockImapFlow.instances.push(this);
  }

  async connect() {
    this.connected = true;
  }

  async getMailboxLock(_mailbox, options) {
    this.lockOptions.push(options);
    return { release() {} };
  }

  async search() {
    return MockImapFlow.searchResults;
  }

  async *fetch(range) {
    this.fetchRanges.push(range);
    for (const uid of range) {
      yield {
        uid,
        emailId: `gmail-${uid}`,
        threadId: "thread-1",
        source: Buffer.from(`message-${uid}`),
        envelope: { subject: `Application update ${uid}` },
        internalDate: new Date("2026-06-15T12:00:00.000Z")
      };
    }
  }

  async logout() {
    this.loggedOut = true;
  }
}

function parseMessage(source) {
  const uid = source.toString().split("-").at(-1);
  return {
    subject: `Thanks for applying ${uid}`,
    from: { text: "jobs@example.com" },
    date: new Date("2026-06-15T12:00:00.000Z"),
    text: "We received your application for Software Engineer.",
    messageId: `<message-${uid}@example.com>`
  };
}

before(() => {
  MockImapFlow.instances.length = 0;
});

after(() => {
  getDb().close();
  const resolved = path.resolve(testDirectory);
  if (resolved.startsWith(path.resolve(os.tmpdir()))) {
    fs.rmSync(resolved, { recursive: true, force: true });
  }
});

test("tests Gmail in read-only mode without scanning messages", async () => {
  const result = await testConnection({ ImapFlowClass: MockImapFlow });
  const instance = MockImapFlow.instances.at(-1);

  assert.equal(result.connected, true);
  assert.equal(instance.configuration.host, "imap.gmail.com");
  assert.equal(instance.configuration.secure, true);
  assert.deepEqual(instance.lockOptions, [{ readOnly: true }]);
  assert.equal(instance.loggedOut, true);
});

test("limits the first scan and then only imports newer UIDs", async () => {
  MockImapFlow.searchResults = [10, 11, 12];
  const firstImported = [];
  const first = await scanInbox({
    ImapFlowClass: MockImapFlow,
    parseMessage,
    importEmail(input) {
      firstImported.push(input);
      return { created: true };
    }
  });

  assert.equal(first.scanned, 2);
  assert.equal(first.lastUid, 12);
  assert.deepEqual(firstImported.map((email) => email.imapUid), [11, 12]);
  assert.equal(firstImported[0].gmailThreadId, "thread-1");
  assert.deepEqual(MockImapFlow.instances.at(-1).lockOptions, [{ readOnly: true }]);

  MockImapFlow.searchResults = [10, 11, 12, 13];
  const secondImported = [];
  const second = await scanInbox({
    ImapFlowClass: MockImapFlow,
    parseMessage,
    importEmail(input) {
      secondImported.push(input);
      return { created: true };
    }
  });

  assert.equal(second.scanned, 1);
  assert.equal(second.lastUid, 13);
  assert.deepEqual(secondImported.map((email) => email.imapUid), [13]);
});

test("deduplicates imported email by RFC message ID", () => {
  const input = {
    subject: "Thanks for applying to Acme",
    sender: "jobs@acme.com",
    body: "We received your application for Software Engineer.",
    receivedAt: "2026-06-15T12:00:00.000Z",
    messageId: "<same-message@acme.com>",
    imapAccount: "tracker-test@gmail.com",
    imapMailbox: "INBOX",
    imapUid: 101
  };

  const first = importRawEmail(input);
  const duplicate = importRawEmail({ ...input, imapUid: 102 });

  assert.equal(first.created, true);
  assert.equal(duplicate.created, false);
  assert.equal(first.emailId, duplicate.emailId);
  assert.equal(getDb().prepare("SELECT COUNT(*) AS count FROM emails WHERE message_id = ?").get(input.messageId).count, 1);
});
