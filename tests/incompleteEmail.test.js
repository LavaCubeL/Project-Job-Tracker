const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { after, test } = require("node:test");

const directory = fs.mkdtempSync(path.join(os.tmpdir(), "tracker-empty-email-"));
process.env.DATABASE_PATH = path.join(directory, "test.sqlite");
process.env.IMAP_USER = "test@example.com";
process.env.IMAP_PASSWORD = "test-password";
process.env.IMAP_MAX_MESSAGES = "100";

const { getDb } = require("../src/db/database");
const { scanInbox } = require("../src/services/imapScanner");

const messages = [
  { subject: "", text: "We received your application for Software Engineer." },
  { subject: "Thank you for applying to Acme", text: "" },
  { subject: "Application update", text: "   ", html: "<p>Unfortunately, we are not moving forward with your application.</p>" },
  { subject: " ", text: " " }
];

class MockImapFlow {
  async connect() {}
  async getMailboxLock() { return { release() {} }; }
  async search() { return [1, 2, 3, 4]; }
  async *fetch(uids) {
    for (const uid of uids) yield { uid, source: Buffer.from(String(uid)) };
  }
  async logout() {}
}

after(() => {
  getDb().close();
  fs.rmSync(directory, { recursive: true, force: true });
});

test("scans missing subjects and bodies, uses HTML fallback, and resumes without repeating", async () => {
  const options = {
    ImapFlowClass: MockImapFlow,
    parseMessage: async (source) => ({
      ...messages[Number(source.toString()) - 1],
      messageId: `<${source.toString()}@example.com>`,
      from: { text: "jobs@acme.com" }
    })
  };
  const result = await scanInbox(options);
  assert.equal(result.scanned, 4);
  assert.equal(result.created, 4);
  assert.equal(result.lastUid, 4);
  assert.equal(result.imported[0].parsed.status, "applied");
  assert.equal(result.imported[1].parsed.status, "applied");
  assert.equal(result.imported[2].parsed.status, "rejected");
  assert.equal(result.imported[3].parsed.isJobRelated, false);
  const second = await scanInbox(options);
  assert.equal(second.scanned, 0);
  assert.equal(second.lastUid, 4);
});
