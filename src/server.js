const { createApp } = require("./app");
const { env } = require("./config/env");
const { initializeSchema } = require("./db/database");

initializeSchema();
const app = createApp();

app.listen(env.port, env.host, () => {
  console.log(`Job tracker API running on http://${env.host}:${env.port}`);
});

