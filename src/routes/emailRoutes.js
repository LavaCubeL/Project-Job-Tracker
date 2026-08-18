const express = require("express");
const {
  importEmail,
  listEmails,
  scanEmails,
  testImapConnection
} = require("../controllers/emailController");

const router = express.Router();

router.post("/import", importEmail);
router.post("/scan", scanEmails);
router.post("/imap/test", testImapConnection);
router.get("/", listEmails);

module.exports = router;
