# Project Job Tracker

Starter backend template for a Node.js, Express, and SQLite job application tracker.

This template is intentionally small. It gives you the folders, database schema, API shape, and rule-based parser starting point without pretending to be a finished production app yet. For a file-by-file explanation, see `TEMPLATE_DETAILS.md`.

## What This Includes

- Express app setup.
- SQLite database connection and schema using Node's built-in SQLite module.
- Manual email import endpoint.
- Application listing and update endpoints.
- Rule-based email parser starter.
- IMAP scanner placeholder.
- A small parser test suite using Node's built-in test runner.

## Getting Started

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell, if `npm` is blocked by the script execution policy, use `npm.cmd` instead:

```bash
npm.cmd install --cache .\.npm-cache
npm.cmd run dev
```

The API starts on `http://localhost:3000` by default.

## API Starter Routes

```text
GET    /health
POST   /emails/import
POST   /emails/scan
GET    /emails
GET    /applications
GET    /applications/:id
PATCH  /applications/:id
GET    /applications/stats
```

## Example Manual Import

```bash
curl -X POST http://localhost:3000/emails/import ^
  -H "Content-Type: application/json" ^
  -d "{\"subject\":\"Thanks for applying to Acme\",\"sender\":\"jobs@acme.com\",\"body\":\"We received your application for Software Engineer.\"}"
```

## Template Details

For a beginner-friendly explanation of what each file does, read:

```text
TEMPLATE_DETAILS.md
```

## Next Build Steps

1. Start the server and test `/health`.
2. Import a few sample job emails through `POST /emails/import`.
3. Improve parser rules using real job email examples.
4. Add route-level tests for the API endpoints.
5. Add request validation for incoming email and application updates.
6. Add scan limits to the IMAP scanner before using it with a large inbox.
7. Add authentication before deploying anywhere public.