const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { after, test } = require("node:test");

const testDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "job-tracker-import-"));
process.env.DATABASE_PATH = path.join(testDirectory, "test.sqlite");

const { getDb } = require("../src/db/database");
const { importRawEmail } = require("../src/services/emailImportService");

after(() => {
  getDb().close();
  fs.rmSync(testDirectory, { recursive: true, force: true });
});

test("a rejection follow-up updates the existing company application", () => {
  const applied = importRawEmail({
    subject: "Thank you for applying to Jane Street",
    sender: "jobs@janestreet.com",
    body: "We received your application.",
    receivedAt: "2026-08-14T19:59:04.000Z",
    messageId: "<application@janestreet.com>"
  });
  const rejected = importRawEmail({
    subject: "Thank you for applying to Jane Street",
    sender: "jobs@recruitment.janestreet.com",
    body: "Unfortunately, we are unable to find a good match for your skills and credentials at this time.",
    receivedAt: "2026-08-18T12:01:06.000Z",
    messageId: "<rejection@janestreet.com>"
  });

  assert.equal(rejected.parsed.status, "rejected");
  assert.equal(rejected.application.id, applied.application.id);
  assert.equal(rejected.application.status, "rejected");
  assert.equal(rejected.application.source_email_id, rejected.emailId);
  assert.equal(getDb().prepare("SELECT COUNT(*) AS count FROM job_applications").get().count, 1);
  assert.deepEqual(
    getDb().prepare("SELECT status FROM status_history ORDER BY id").all().map((row) => row.status),
    ["applied", "rejected"]
  );
});
