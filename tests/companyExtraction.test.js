const assert = require("node:assert/strict");
const { test } = require("node:test");
const { parseJobEmail } = require("../src/services/emailParser");

test("extracts Ankura from an HTML acknowledgement sent by Workday", () => {
  const parsed = parseJobEmail({
    subject: "Thank you for your application",
    sender: "ankura@myworkday.com",
    body: `<html><head><style>body { font-family: Verdana; }</style></head>
      <body><div>Dear applicant,<br><br>
      Thank you for your recent application to the position of R104977 University Intern,
      Risk Advisory, eDiscovery (Open). We are currently reviewing your experience and
      qualifications, and if your background corresponds to our current needs, a member
      of the Ankura People Acquisition team will contact you soon.<br><br>
      Thank you for your interest in Ankura, where Collaboration Drives Results!<br><br>
      Regards,<br>The Ankura People Acquisition Team</div></body></html>`
  });
  assert.equal(parsed.company, "Ankura");
});

test("uses the employer signature rather than a shared recruiting platform", () => {
  const parsed = parseJobEmail({
    subject: "Application received",
    sender: "notifications@myworkday.com",
    body: "We received your application. Regards,\nThe Example Labs Talent Acquisition Team"
  });
  assert.equal(parsed.company, "Example Labs");
});

test("ignores HTML style and script content when finding the employer", () => {
  const parsed = parseJobEmail({
    subject: "Application received",
    sender: "notifications@myworkday.com",
    body: '<style>/* Regards, The Wrong Company Talent Acquisition Team */</style><script>"Regards, The Wrong Company HR Team"</script><p>Regards,<br>The Ankura People Acquisition Team</p>'
  });
  assert.equal(parsed.company, "Ankura");
});

test("retains the sender-domain fallback when the employer is not stated", () => {
  const parsed = parseJobEmail({
    subject: "Application received",
    sender: "jobs@acme.com",
    body: "We received your application."
  });
  assert.equal(parsed.company, "Acme");
});
