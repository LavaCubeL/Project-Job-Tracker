# Template Details

This file explains what has been added to the Project Job Tracker backend template so far. The goal of the template is to give you a clean starting point for a backend project without hiding too much behind magic.

## Big Picture

This project is a backend-only job application tracker. It is designed to receive email content, decide whether the email is related to a job application, save the email in SQLite, and optionally create a job application record from it.

The backend uses:

- Node.js as the runtime.
- Express for API routes.
- SQLite for local database storage.
- Node's built-in `node:sqlite` module for database access.
- A rule-based parser instead of AI or the Gmail API.
- Optional IMAP scanning for reading emails directly from an inbox later.

## What the README Section Means

### Starter backend template

The README says this is a starter backend template because it is not meant to be a finished production app yet. It gives you the main folders, files, route structure, database tables, and parsing flow so you can build from a real foundation.

### Express app setup

Express is the web server framework. It lets the project define API endpoints such as `/health`, `/emails/import`, and `/applications`.

The Express setup lives mainly in:

- `src/app.js`
- `src/server.js`
- `src/routes/emailRoutes.js`
- `src/routes/applicationRoutes.js`

### SQLite database connection and schema

SQLite is the database. It stores emails, job applications, and status history in a local file.

The database setup lives in:

- `src/db/database.js`
- `src/db/schema.sql`

The database file is created under the `data/` folder when the app first needs it.

### Manual email import endpoint

This lets you send email text to the backend yourself instead of using Gmail API access. For example, you can paste the subject, sender, and body into an API request.

The route is:

```text
POST /emails/import
```

The related files are:

- `src/routes/emailRoutes.js`
- `src/controllers/emailController.js`
- `src/services/emailImportService.js`

### Application listing and update endpoints

These endpoints let you view job applications that were created from emails and manually update fields like status, company, role, or notes.

The routes are:

```text
GET   /applications
GET   /applications/:id
PATCH /applications/:id
GET   /applications/stats
```

The related files are:

- `src/routes/applicationRoutes.js`
- `src/controllers/applicationController.js`

### Rule-based email parser starter

The parser looks for simple phrases in the email subject and body. For example, it can detect emails that look like application confirmations, interviews, rejections, or offers.

The parser lives in:

- `src/services/emailParser.js`

It currently detects these statuses:

- `applied`
- `interview`
- `rejected`
- `offer`
- `unknown`

### IMAP scanner placeholder

The project does not use the Gmail API. Instead, it has a starter IMAP scanner. IMAP is a normal email protocol that can read messages from many email providers if the account allows it.

The scanner lives in:

- `src/services/imapScanner.js`

The route is:

```text
POST /emails/scan
```

Right now, this scanner expects IMAP settings in `.env`. It connects, reads messages, parses them, and passes them into the same import service used by manual imports.

### Parser test suite

There are simple tests for the parser using Node's built-in test runner.

The test file is:

- `tests/emailParser.test.js`

The test command is:

```bash
npm.cmd test
```

## File-by-File Explanation

### `.env.example`

This is a sample environment file. It shows which settings the app expects.

Important values:

- `PORT`: which port the API runs on.
- `DATABASE_PATH`: where the SQLite database file should be stored.
- `IMAP_HOST`, `IMAP_PORT`, `IMAP_USER`, `IMAP_PASSWORD`: email inbox connection settings for later scanning.
- `IMAP_MAILBOX`: which mailbox to scan, usually `INBOX`.

You normally copy this file to `.env` and fill in your own values.

### `.gitignore`

This tells Git which files and folders should not be committed.

Ignored items include:

- `node_modules/`: installed dependencies.
- `.env`: private settings and passwords.
- `data/`: local SQLite database files.
- `.npm-cache/`: local npm cache used to avoid your Windows npm cache permission issue.
- `coverage/`: test coverage output if added later.

### `package.json`

This describes the Node project.

Important parts:

- `scripts.dev`: starts the server in watch mode.
- `scripts.start`: starts the server normally.
- `scripts.test`: runs tests with Node's built-in test runner.
- `dependencies`: lists packages the backend needs.

Current dependencies:

- `express`: API server framework.
- `dotenv`: loads `.env` settings.
- `imapflow`: connects to email inboxes through IMAP.
- `mailparser`: converts raw email messages into readable text.
- `morgan`: logs HTTP requests while developing.

### `package-lock.json`

This was created after the successful install. It locks exact dependency versions so installs are more consistent across machines.

You normally commit this file for a Node project.

### `README.md`

This is the quick-start guide. It explains what the project is, how to install dependencies, how to start the server, and which API routes exist.

The Windows-specific command is important on your machine:

```bash
npm.cmd install --cache .\.npm-cache
```

That command avoids two problems we saw:

- PowerShell blocking `npm.ps1`.
- npm being unable to write to the global npm cache folder.

### `src/server.js`

This is the entry point that actually starts the backend server.

It imports the Express app from `src/app.js`, reads the port from config, and listens for requests.

### `src/app.js`

This creates and configures the Express app.

It does four main things:

- Adds request logging with `morgan`.
- Allows JSON request bodies with `express.json()`.
- Registers the `/emails` and `/applications` routes.
- Adds basic 404 and error handling.

The `/health` route also lives here. It is a simple route you can use to confirm the API is running.

### `src/config/env.js`

This loads settings from `.env` using `dotenv` and turns them into one `env` object.

Other files import this instead of reading `process.env` everywhere. That keeps configuration in one place.

### `src/db/database.js`

This manages the SQLite connection.

It uses Node's built-in `node:sqlite` module, so the project does not need a native SQLite npm package like `better-sqlite3`.

Main functions:

- `getDb()`: opens the database and returns the database connection.
- `initializeSchema()`: reads `schema.sql` and creates tables if they do not exist yet.

### `src/db/schema.sql`

This file defines the database tables.

Tables:

- `emails`: stores imported or scanned email information.
- `job_applications`: stores job application records created from emails.
- `status_history`: stores changes to an application's status over time.

The `emails` table also has a uniqueness rule to help prevent duplicate imports.

### `src/routes/emailRoutes.js`

This defines the email-related API routes.

Routes:

```text
POST /emails/import
POST /emails/scan
GET  /emails
```

This file does not contain business logic. It connects URL paths to controller functions.

### `src/routes/applicationRoutes.js`

This defines the job application API routes.

Routes:

```text
GET   /applications/stats
GET   /applications
GET   /applications/:id
PATCH /applications/:id
```

The `/stats` route is listed before `/:id` so Express does not mistake the word `stats` for an application ID.

### `src/controllers/emailController.js`

This handles HTTP request and response logic for email routes.

Main functions:

- `importEmail()`: receives email data from the request body and passes it to the import service.
- `scanEmails()`: starts an IMAP scan.
- `listEmails()`: returns stored email records from SQLite.

### `src/controllers/applicationController.js`

This handles HTTP request and response logic for application routes.

Main functions:

- `listApplications()`: returns all job applications.
- `getApplication()`: returns one application plus its status history.
- `updateApplication()`: updates allowed fields and records status changes.
- `getApplicationStats()`: counts applications by status.

Allowed update fields are:

- `company`
- `role`
- `status`
- `notes`

### `src/services/emailImportService.js`

This is the core manual import flow.

It does these steps:

1. Makes sure the database schema exists.
2. Reads `subject`, `sender`, `receivedAt`, and email body from the input.
3. Requires `subject` and `body`.
4. Creates a hash of the body for duplicate detection.
5. Runs the email through the parser.
6. Saves the email record.
7. If the email looks job-related, creates a job application record.
8. Adds an initial status history record.

This file is important because both manual imports and IMAP scans can use the same flow.

### `src/services/emailParser.js`

This is the first version of the rule-based parser.

It tries to detect:

- Whether the email is job-related.
- The job application status.
- The company name.
- The role title.
- A possible next action.

Example phrases it recognizes:

- `thanks for applying`
- `we received your application`
- `interview`
- `schedule a call`
- `not moving forward`
- `pleased to offer`

This parser is intentionally simple. It should be expanded over time using real email examples.

### `src/services/imapScanner.js`

This is the optional email inbox scanner.

It uses:

- `imapflow` to connect to the inbox.
- `mailparser` to parse raw emails.
- `importRawEmail()` to save and process each email.

It is intended to be read-only. It does not delete or modify emails.

### `src/utils/hash.js`

This contains small helper functions for hashing text.

Main function:

- `hashText(value)`: normalizes text and creates a SHA-256 hash.

This is used to help identify duplicate email imports.

### `tests/emailParser.test.js`

This tests the parser behavior.

Current tests check that the parser can detect:

- Application confirmation emails.
- Interview emails.
- Rejection emails.
- Non-job-related emails.

## Current State

Already working at a starter level:

- Project structure.
- Dependency install.
- Express app setup.
- Manual email import flow.
- SQLite schema creation during import.
- Duplicate email protection for matching sender, subject, received date, and body hash.
- Basic application creation from job-related emails.
- Basic status history creation.
- Parser tests.

Still needs more work before becoming a finished app:

- Better request validation.
- More parser rules from real emails.
- Safer IMAP scan limits so it does not scan every message forever.
- Authentication if exposed outside your own computer.
- More tests for API routes and database behavior.
- A frontend or dashboard if you want a visual interface.

## Recommended Next Steps

1. Start the server and test `/health`.
2. Send a few manual email imports using real or fake job emails.
3. Check the created application records.
4. Improve parser rules when it misses a company, role, or status.
5. Add API route tests after the route behavior feels stable.
6. Add IMAP settings only when you are ready to connect a real inbox.