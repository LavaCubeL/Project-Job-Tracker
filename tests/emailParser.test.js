const assert = require("node:assert/strict");
const test = require("node:test");
const { parseJobEmail } = require("../src/services/emailParser");

test("detects an application confirmation email", () => {
  const parsed = parseJobEmail({
    subject: "Thanks for applying to Acme",
    sender: "jobs@acme.com",
    body: "We received your application for Software Engineer.",
    receivedAt: "2026-06-15T12:00:00.000Z"
  });

  assert.equal(parsed.isJobRelated, true);
  assert.equal(parsed.status, "applied");
  assert.equal(parsed.company, "Acme");
  assert.equal(parsed.role, "Software Engineer");
});

test("detects an interview email", () => {
  const parsed = parseJobEmail({
    subject: "Interview for Backend Developer",
    sender: "recruiting@example.com",
    body: "Please share your availability to schedule a call."
  });

  assert.equal(parsed.status, "interview");
  assert.equal(parsed.nextAction, "schedule_interview");
});

test("detects a rejection email", () => {
  const parsed = parseJobEmail({
    subject: "Application update",
    sender: "talent@example.com",
    body: "Unfortunately, we are not moving forward with your application."
  });

  assert.equal(parsed.status, "rejected");
});

test("keeps unknown emails as unknown", () => {
  const parsed = parseJobEmail({
    subject: "Weekly newsletter",
    sender: "news@example.com",
    body: "Here are this week's updates."
  });


  assert.equal(parsed.isJobRelated, false);
  assert.equal(parsed.status, "unknown");
});

test("detects an offer email", () => {
const parsed = parseJobEmail({
  subject: " employment signature",
  sender: "pandaTalent@example.com",
  body: "Your Employment Agreement is now available for review and signature."
  
});
assert.equal(parsed.status, "offer")
});