const STATUS_RULES = [
  {
    status: "offer",
    patterns: [/offer/i, /pleased to offer/i, /job offer/i,/make a great addition/i, /Your Employment Agreement/i]
  },
  {
    status: "interview",
    patterns: [/interview with /i, /schedule a call/i, /meet with/i, /next round/i,/You've been invited to an interview/i]
  },
  {
    status: "rejected",
    patterns: [/not moving forward/i, /unfortunately/i, /other candidates/i, /not selected/i]
  },
  {
    status: "applied",
    patterns: [/application received/i, /thanks for applying/i, /thank you for applying/i, /we received your application/i,/thank you for submitting your application/i ]
  }
];

function parseJobEmail({ subject = "", sender = "", body = "", receivedAt = "" }) {
  const text = `${subject}\n${body}`;
  const status = detectStatus(text);
  const company = detectCompany({ subject, sender, body });
  const role = detectRole(text);

  return {
    isJobRelated: status !== "unknown" || /job|career|application|applying|recruit/i.test(text),
    status,
    company,
    role,
    applicationDate: receivedAt || null,
    nextAction: detectNextAction(text)
  };
}

function detectStatus(text) {
  for (const rule of STATUS_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(text))) {
      return rule.status;
    }
  }

  return "unknown";
}

function detectCompany({ subject, sender, body }) {
  const combined = `${subject}\n${body}`;
  const companyMatch =
    combined.match(/(?:at|with|from)\s+([A-Z][A-Za-z0-9&.,' -]{1,50})/) ||
    combined.match(/([A-Z][A-Za-z0-9&.,' -]{1,50})\s+(?:careers|recruiting|talent)/i);

  if (companyMatch) {
    return cleanValue(companyMatch[1]);
  }

  const domainMatch = String(sender).match(/@([a-z0-9-]+)\./i);
  return domainMatch ? titleCase(domainMatch[1]) : null;
}

function detectRole(text) {
  const roleMatch =
    text.match(/(?:role:|position:|job title:)\s+([A-Z][A-Za-z0-9&.,' /+-]{2,80})/i) ||
    text.match(/application\s+(?:for|to)\s+([A-Z][A-Za-z0-9&.,' /+-]{2,80})/i) ||
    text.match(/interview\s+for\s+([A-Z][A-Za-z0-9&.,' /+-]{2,80})/i);

  return roleMatch ? cleanValue(roleMatch[1]) : null;
}

function detectNextAction(text) {
  if (/schedule|calendar|availability/i.test(text)) {
    return "schedule_interview";
  }

  if (/complete|assessment|take-home|assignment/i.test(text)) {
    return "complete_assessment";
  }

  return null;
}

function cleanValue(value) {
  return String(value)
    .replace(/[.!?].*$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function titleCase(value) {
  return String(value)
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

module.exports = { parseJobEmail };
