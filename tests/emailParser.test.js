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
    subject: "Employment signature",
    sender: "pandaTalent@example.com",
    body: "Your Employment Agreement is now available for review and signature."
  });

  assert.equal(parsed.status, "offer");
  assert.equal(parsed.isJobRelated, true);
});

test("detects a formal job offer", () => {
  const parsed = parseJobEmail({
    subject: "Your job offer from Acme",
    sender: "talent@acme.com",
    body: "We are pleased to extend you an offer for the Software Engineer role."
  });

  assert.equal(parsed.status, "offer");
  assert.equal(parsed.isJobRelated, true);
});

test("does not treat a promotional offer as a job offer", () => {
  const parsed = parseJobEmail({
    subject: "A special offer just for you",
    sender: "deals@cinema.example",
    body: "This weekend we offer members 20% off tickets. See our careers page for more."
  });

  assert.equal(parsed.status, "unknown");
  assert.equal(parsed.isJobRelated, false);
});

test("does not treat what we offer in a job alert as an employment offer", () => {
  const parsed = parseJobEmail({
    subject: "New software jobs you may like",
    sender: "alerts@jobs.example",
    body: "Browse open roles and learn what we offer our employees. Apply today."
  });

  assert.equal(parsed.status, "unknown");
  assert.equal(parsed.isJobRelated, false);
});

test("detects an application-submitted confirmation", () => {
  const parsed = parseJobEmail({
    subject: "Application submitted",
    sender: "no-reply@greenhouse.example",
    body: "Your application has been received for the Data Analyst position."
  });

  assert.equal(parsed.status, "applied");
  assert.equal(parsed.isJobRelated, true);
});

test("does not treat a financial application as a job application", () => {
  const parsed = parseJobEmail({
    subject: "Continue your application",
    sender: "accounts@bank.example",
    body: "Return to your credit card application and review our latest offer."
  });

  assert.equal(parsed.status, "unknown");
  assert.equal(parsed.isJobRelated, false);
});

test("does not import a general career newsletter", () => {
  const parsed = parseJobEmail({
    subject: "Weekly career advice",
    sender: "newsletter@example.com",
    body: "Job search tips, career news, and recruiting trends for this week."
  });

  assert.equal(parsed.status, "unknown");
  assert.equal(parsed.isJobRelated, false);
});

test("does not import an internship recruiting newsletter", () => {
  const parsed = parseJobEmail({
    subject: "Exclusive: Fall Internships with Lincoln Center!",
    sender: "opportunities@example.org",
    body: "Our recruiting team is sharing several open internship positions. Review the schedule and apply online."
  });

  assert.equal(parsed.status, "unknown");
  assert.equal(parsed.isJobRelated, false);
});

test("does not treat unfortunately in a news digest as a rejection", () => {
  const parsed = parseJobEmail({
    subject: "Why is President Trump very smart?",
    sender: "suggested-spaces@quora.com",
    body: "Unfortunately, some of his classmates are still alive and kept the rankings sheet."
  });

  assert.equal(parsed.status, "unknown");
  assert.equal(parsed.isJobRelated, false);
});

test("does not treat unfortunately in a Reddit digest as a rejection", () => {
  const parsed = parseJobEmail({
    subject: "I just lost my job after being employed for only 3 weeks",
    sender: "noreply@redditmail.com",
    body: "Y'all wanted an update? Unfortunately, you got one. Read the latest community posts."
  });

  assert.equal(parsed.status, "unknown");
  assert.equal(parsed.isJobRelated, false);
});

test("does not treat a sales call invitation as an interview", () => {
  const parsed = parseJobEmail({
    subject: "See our product in action",
    sender: "sales@example.com",
    body: "Schedule a call to meet with our account team and discuss pricing."
  });

  assert.equal(parsed.status, "unknown");
  assert.equal(parsed.isJobRelated, false);
});

test("detects a rejection that politely mentions other candidates", () => {
  const parsed = parseJobEmail({
    subject: "Update on your application",
    sender: "recruiting@example.com",
    body: "Unfortunately, we decided to move forward with other candidates for this role."
  });

  assert.equal(parsed.status, "rejected");
  assert.equal(parsed.isJobRelated, true);
});

test("prioritizes body rejection evidence over an application-confirmation subject", () => {
  const parsed = parseJobEmail({
    subject: "Thank you for applying to Jane Street",
    sender: "jobs@recruitment.janestreet.com",
    body: "Unfortunately, we are unable to find a good match for your skills and credentials at this time."
  });

  assert.equal(parsed.status, "rejected");
  assert.equal(parsed.company, "Jane Street");
  assert.equal(parsed.isJobRelated, true);
});
