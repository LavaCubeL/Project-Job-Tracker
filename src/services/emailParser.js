const STATUS_RULES = [
  {
    status: "offer",
    patterns: [
      /\b(?:formal\s+)?job offer\b/i,
      /\boffer (?:of|for) employment\b/i,
      /\bemployment (?:offer|agreement)\b/i,
      /\boffer letter\b/i,
      /\b(?:pleased|delighted|excited|happy) to (?:extend|make) (?:you )?an? offer\b/i,
      /\b(?:pleased|delighted|excited|happy) to offer you (?:the|a) (?:position|role)\b/i,
      /\bwe(?:'d| would) like to offer you (?:the|a) (?:position|role)\b/i,
      /\bcongratulations.{0,80}\boffer (?:you|of employment|for the (?:position|role))\b/is
    ]
  },
  {
    status: "interview",
    patterns: [
      /\binterview (?:with|for)\b/i,
      /\binvit(?:e|ed|ation).{0,80}\binterview\b/is,
      /\binterview.{0,80}\b(?:schedule|availability|calendar)\b/is,
      /\b(?:schedule|availability|calendar).{0,80}\binterview\b/is,
      /\b(?:application|candidacy|hiring process|recruiter|recruiting).{0,160}\b(?:schedule a call|meet with|next round)\b/is,
      /\b(?:schedule a call|meet with|next round).{0,160}\b(?:application|candidacy|hiring process|recruiter|recruiting)\b/is
    ]
  },
  {
    status: "rejected",
    patterns: [
      /\bunable to find a good match\b/i,
      /\bnot (?:be )?moving forward with (?:your|the) (?:application|candidacy)\b/i,
      /\b(?:application|candidacy).{0,120}\bnot (?:be )?moving forward\b/is,
      /\b(?:not selected|not chosen) (?:for|to (?:advance|move forward|continue))\b/i,
      /\b(?:move|moving|proceed|proceeding|pursue|pursuing) (?:forward )?with (?:another|other) candidates?\b/i,
      /\b(?:unfortunately|regrettably).{0,180}\b(?:not moving forward|not selected|not chosen|other candidates|unable to proceed|not be advancing|won't be advancing|will not be advancing)\b/is,
      /\b(?:not moving forward|not selected|not chosen|other candidates|unable to proceed|not be advancing|won't be advancing|will not be advancing).{0,180}\b(?:application|candidacy|position|role)\b/is
    ]
  },
  {
    status: "applied",
    patterns: [
      /\b(?:job )?application (?:has been |was )?(?:received|submitted)\b/i,
      /\b(?:thanks|thank you) for applying\b/i,
      /\bwe(?:['’]ve| have)? received your application\b/i,
      /\b(?:thanks|thank you) for submitting your application\b/i,
      /\bconfirmation of your application\b/i,
      /\byou (?:have |successfully )?applied (?:for|to)\b/i,
      /\byour application (?:for|to).{0,100}\bhas been (?:received|submitted)\b/is
    ]
  }
];

const DIRECT_APPLICATION_PATTERNS = [
  /\b(?:application|candidacy) (?:for|to) (?:the )?.{2,100}\b(?:position|role|job)\b/is,
  /\b(?:assessment|take-home assignment|coding challenge).{0,120}\b(?:application|candidate|position|role)\b/is,
  /\b(?:application|candidate|position|role).{0,120}\b(?:assessment|take-home assignment|coding challenge)\b/is
];

function parseJobEmail({ subject = "", sender = "", body = "", receivedAt = "" }) {
  const text = `${subject}\n${body}`;
  // A polite application-confirmation subject is sometimes reused for a later
  // rejection. Treat explicit rejection language in the body as authoritative.
  const status = detectStatus(subject, body);
  const company = detectCompany({ subject, sender, body });
  const role = detectRole(text);

  return {
    isJobRelated: status !== "unknown" || DIRECT_APPLICATION_PATTERNS.some((pattern) => pattern.test(text)),
    status,
    company,
    role,
    applicationDate: receivedAt || null,
    nextAction: detectNextAction(withoutConditionalInterviewSentences(text))
  };
}

function detectStatus(subject, body) {
  const rejectionRule = STATUS_RULES.find((rule) => rule.status === "rejected");
  if (rejectionRule.patterns.some((pattern) => pattern.test(body))) {
    return "rejected";
  }

  const text = `${subject}\n${body}`;
  const interviewText = withoutConditionalInterviewSentences(text);
  for (const rule of STATUS_RULES) {
    const evidence = rule.status === "interview" ? interviewText : text;
    if (rule.patterns.some((pattern) => pattern.test(evidence))) {
      return rule.status;
    }
  }

  return "unknown";
}

function withoutConditionalInterviewSentences(text) {
  // Acknowledgements often describe interviews that depend on a future
  // selection decision. Keep separate, actual invitations as evidence.
  const selectionConditions = [
    /\bif\s+(?:your|the)\s+(?:qualifications?|skills?|experience|profile)\b.{0,100}\b(?:match|matches|meet|meets|fit|fits)\b/i,
    /\bif\s+(?:you\s+(?:are\s+)?|you['’]re\s+)?(?:selected|shortlisted)\b/i,
    /\b(?:if|should)\s+(?:your|the)\s+application\b.{0,80}\b(?:selected|shortlisted)\b/i,
    /\bshould\s+you\s+be\s+(?:selected|shortlisted)\b/i
  ];
  return text.split(/(?<=[.!?])\s+|\n+/)
    .filter((sentence) => !selectionConditions.some((pattern) => pattern.test(sentence)))
    .join("\n");
}

function detectCompany({ subject, sender, body }) {
  // HTML-only emails include markup and styles that are not employer text.
  const readableBody = body
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, " ")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const combined = `${subject}\n${readableBody}`;
  const companyMatch =
    subject.match(/\b(?:thanks|thank you) for applying to\s+([A-Z][A-Za-z0-9&.,' -]{1,50})/i) ||
    // Prefer an explicit employer signature to a shared platform's domain.
    readableBody.match(/\b(?:regards|sincerely)[,\s]+(?:the\s+)?([A-Z][A-Za-z0-9&.' -]{1,50}?)\s+(?:people acquisition|talent acquisition|recruiting|recruitment|human resources|hr)\s+team\b/i) ||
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
