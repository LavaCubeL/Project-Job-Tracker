const express = require("express");
const morgan = require("morgan");
const path = require("path");
const emailRoutes = require("./routes/emailRoutes");
const applicationRoutes = require("./routes/applicationRoutes");

function createApp() {
  const app = express();

  app.use(morgan("dev"));
  app.use(express.json({ limit: "1mb" }));
  app.use(express.static(path.join(__dirname, "public")));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/emails", emailRoutes);
  app.use("/applications", applicationRoutes);

  app.use((req, res) => {
    res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
  });

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(err.status || 500).json({
      error: err.message || "Internal server error"
    });
  });

  return app;
}

module.exports = { createApp };
