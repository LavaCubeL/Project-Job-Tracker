const express = require("express");
const {
  getApplication,
  getApplicationStats,
  listApplications,
  updateApplication
} = require("../controllers/applicationController");

const router = express.Router();

router.get("/stats", getApplicationStats);
router.get("/", listApplications);
router.get("/:id", getApplication);
router.patch("/:id", updateApplication);

module.exports = router;

