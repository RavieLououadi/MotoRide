const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const projectRoot = path.resolve(__dirname, "../..");

test("all checked-in SQL migrations have an ordered and documented execution plan", () => {
  const migrationDirectory = path.join(projectRoot, "database", "migrations");
  const sqlFiles = fs.readdirSync(migrationDirectory)
    .filter((name) => name.endsWith(".sql"))
    .sort();
  const documentation = fs.readFileSync(
    path.join(migrationDirectory, "README.md"),
    "utf8"
  );

  assert.deepEqual(sqlFiles, [
    "2026-11-07-add-profile-photo.sql",
    "2026-11-09-auth-and-ride-security.sql",
    "2026-11-10-ride-tracking-pricing.sql",
    "2026-12-04-document-verification.sql"
  ]);
  for (const migration of sqlFiles) {
    assert.ok(documentation.includes(migration));
    const sql = fs.readFileSync(path.join(migrationDirectory, migration), "utf8");
    assert.match(sql, /\bALTER TABLE\b/);
  }

  const authMigration = fs.readFileSync(
    path.join(migrationDirectory, sqlFiles[1]),
    "utf8"
  );
  assert.match(authMigration, /email_verified/);
  assert.match(authMigration, /session_version/);
  assert.match(authMigration, /CREATE TABLE account_token/);
  assert.match(authMigration, /ADD COLUMN id_moto/);
});

test("environment examples contain placeholders only and are not ignored", () => {
  const backendExample = fs.readFileSync(
    path.join(projectRoot, "backend", ".env.example"),
    "utf8"
  );
  const frontendExample = fs.readFileSync(
    path.join(projectRoot, "frontend", ".env.example"),
    "utf8"
  );
  const gitignore = fs.readFileSync(path.join(projectRoot, ".gitignore"), "utf8");

  assert.match(backendExample, /^BACKUP_ENCRYPTION_KEY=$/m);
  assert.match(backendExample, /^SMTP_PASSWORD=$/m);
  assert.match(backendExample, /^REDIS_URL=$/m);
  assert.match(frontendExample, /VITE_API_BASE_URL=http:\/\/127\.0\.0\.1:3000\/api/);
  assert.match(gitignore, /^\*\*\/\.env\.\*$/m);
  assert.match(gitignore, /^!\*\*\/\.env\.example$/m);
  assert.ok(!fs.existsSync(path.join(projectRoot, "backend", ".env.sample")));
  assert.ok(!fs.existsSync(path.join(projectRoot, "frontend", ".env.sample")));
});

test("deployment instructions cover key handling, SMTP, TLS, shared limits, and manual migrations", () => {
  const deployment = fs.readFileSync(
    path.join(projectRoot, "backend", "DEPLOYMENT.md"),
    "utf8"
  );
  for (const requiredTopic of [
    "BACKUP_ENCRYPTION_KEY",
    "SMTP_HOST",
    "SMTP_PASSWORD",
    "REDIS_URL",
    "DB_SSL_CA",
    "CORS_ALLOWED_ORIGINS",
    "VITE_API_BASE_URL",
    "ne sont pas exécutés automatiquement"
  ]) {
    assert.ok(deployment.includes(requiredTopic), `Missing deployment topic: ${requiredTopic}`);
  }
});
