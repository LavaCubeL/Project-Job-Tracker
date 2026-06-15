const crypto = require("crypto");

function hashText(value) {
  return crypto
    .createHash("sha256")
    .update(normalizeText(value))
    .digest("hex");
}

function normalizeText(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

module.exports = {
  hashText,
  normalizeText
};

