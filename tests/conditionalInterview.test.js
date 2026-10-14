const assert = require("node:assert/strict");
const { test } = require("node:test");
const { parseJobEmail } = require("../src/services/emailParser");

const confirmation = "Thank you for your interest in potential opportunities at VanEck. We’ve received your application and will review it carefully. If your qualifications match any of our current openings, a member of our HR team will be in touch to schedule an interview. Thank you again for your interest in VanEck and we wish you success in your job search. Regards, VanEck HR Team";

test("VanEck receipt with a conditional future interview remains applied", () => {
  const parsed = parseJobEmail({ subject: "Application update", body: confirmation });
  assert.equal(parsed.status, "applied");
  assert.equal(parsed.isJobRelated, true);
  assert.equal(parsed.nextAction, null);
});

test("conditional selection does not constitute an interview invitation", () => {
  const parsed = parseJobEmail({
    subject: "Application received",
    body: "If you are selected, we will schedule an interview."
  });
  assert.equal(parsed.status, "applied");
  assert.equal(parsed.nextAction, null);
});

test("a real invitation still takes precedence over receipt language", () => {
  const parsed = parseJobEmail({
    subject: "Application update",
    body: confirmation + " We would like to invite you to an interview. Please share your availability."
  });
  assert.equal(parsed.status, "interview");
  assert.equal(parsed.nextAction, "schedule_interview");
});

test("a conditional scheduling preference is still a real invitation", () => {
  const parsed = parseJobEmail({
    subject: "Interview invitation",
    body: "If you are available on Monday, please schedule an interview using our calendar."
  });
  assert.equal(parsed.status, "interview");
  assert.equal(parsed.nextAction, "schedule_interview");
});
