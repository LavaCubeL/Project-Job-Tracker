const { getDb } = require("../db/database");

function listApplications(_req, res, next) {
  try {
    const applications = getDb()
      .prepare("SELECT * FROM job_applications ORDER BY last_updated_at DESC")
      .all();

    res.json({ applications });
  } catch (err) {
    next(err);
  }
}

function getApplication(req, res, next) {
  try {
    const application = getDb()
      .prepare("SELECT * FROM job_applications WHERE id = ?")
      .get(req.params.id);

    if (!application) {
      return res.status(404).json({ error: "Application not found" });
    }

    const history = getDb()
      .prepare("SELECT * FROM status_history WHERE application_id = ? ORDER BY created_at DESC")
      .all(req.params.id);

    return res.json({ application, history });
  } catch (err) {
    return next(err);
  }
}

function updateApplication(req, res, next) {
  try {
    const allowed = ["company", "role", "status", "notes"];
    const updates = Object.fromEntries(
      Object.entries(req.body || {}).filter(([key]) => allowed.includes(key))
    );

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: "No valid fields provided" });
    }

    const existing = getDb()
      .prepare("SELECT * FROM job_applications WHERE id = ?")
      .get(req.params.id);

    if (!existing) {
      return res.status(404).json({ error: "Application not found" });
    }

    const setClause = Object.keys(updates).map((key) => `${key} = ?`).join(", ");
    const values = [...Object.values(updates), req.params.id];

    getDb()
      .prepare(`UPDATE job_applications SET ${setClause}, last_updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
      .run(...values);

    if (updates.status && updates.status !== existing.status) {
      getDb()
        .prepare("INSERT INTO status_history (application_id, status, source, notes) VALUES (?, ?, ?, ?)")
        .run(req.params.id, updates.status, "manual", updates.notes || null);
    }

    const application = getDb()
      .prepare("SELECT * FROM job_applications WHERE id = ?")
      .get(req.params.id);

    return res.json({ application });
  } catch (err) {
    return next(err);
  }
}

function getApplicationStats(_req, res, next) {
  try {
    const statuses = getDb()
      .prepare("SELECT status, COUNT(*) AS count FROM job_applications GROUP BY status ORDER BY count DESC")
      .all();

    res.json({ statuses });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getApplication,
  getApplicationStats,
  listApplications,
  updateApplication
};

