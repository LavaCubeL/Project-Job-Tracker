const express = require("express");
const {
  importEmail,
  listEmails,
  scanEmails
} = require("../controllers/emailController");

const router = express.Router();

router.post("/import", importEmail);
router.post("/scan", scanEmails);
router.get("/", listEmails);

module.exports = router;

