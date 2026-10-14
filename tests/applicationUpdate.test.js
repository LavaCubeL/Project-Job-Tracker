const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { after, test } = require("node:test");
const directory = fs.mkdtempSync(path.join(os.tmpdir(), "tracker-update-"));
process.env.DATABASE_PATH = path.join(directory, "test.sqlite");
const { getDb, initializeSchema } = require("../src/db/database");
const { updateApplication } = require("../src/controllers/applicationController");
after(() => { getDb().close(); fs.rmSync(directory, { recursive: true, force: true }); });

test("corrects an application and records the status change", () => {
  initializeSchema();
  const inserted = getDb().prepare("INSERT INTO job_applications (company, status) VALUES (?, ?)").run("VanEck", "interview");
  let response;
  let failure;
  updateApplication({ params: { id: String(inserted.lastInsertRowid) }, body: { status: "applied", notes: "Conditional future interview only." } },
    { json(value) { response = value; } }, (error) => { failure = error; });
  assert.equal(failure, undefined);
  assert.equal(response.application.status, "applied");
  assert.equal(response.application.notes, "Conditional future interview only.");
  const history = getDb().prepare("SELECT status, source FROM status_history WHERE application_id = ?").all(inserted.lastInsertRowid);
  assert.deepEqual(history.map(row => ({...row})), [{status:"applied", source:"manual"}]);
});
