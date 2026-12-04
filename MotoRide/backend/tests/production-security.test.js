const assert = require("node:assert/strict");
const { once } = require("node:events");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const temporaryCa = path.join(os.tmpdir(), `motoride-test-ca-${process.pid}.pem`);
process.env.NODE_ENV = "production";
process.env.CORS_ALLOWED_ORIGINS = "https://motoride.example.test";
process.env.TRUST_PROXY = "1";
process.env.REDIS_URL = "rediss://motoride:test-password@ratelimit.example.test:6380";
process.env.DB_SSL_CA = temporaryCa;
fs.writeFileSync(temporaryCa, "test CA material");

const {
  createRateLimiter,
  getRateLimitConfiguration,
  getTrustedProxySetting,
  LOGIN_ATTEMPT_LIMIT,
  LOGIN_WINDOW_MS
} = require("../src/middlewares/auth-rate-limits");
const { assertApplicationOriginAllowed } =
  require("../src/config/public-origins");
const app = require("../src/app");

test("production API requires HTTPS and returns security headers", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    await once(server, "close");
    fs.rmSync(temporaryCa, { force: true });
  });
  const address = server.address();
  const base = `http://127.0.0.1:${address.port}`;

  const insecure = await fetch(`${base}/api/health`);
  assert.equal(insecure.status, 426);
  const secure = await fetch(`${base}/api/health`, {
    headers: {
      "X-Forwarded-Proto": "https",
      Origin: "https://motoride.example.test"
    }
  });
  assert.equal(secure.status, 200);
  assert.equal(
    secure.headers.get("access-control-allow-origin"),
    "https://motoride.example.test"
  );
  assert.ok(secure.headers.get("strict-transport-security"));

  const deniedOrigin = await fetch(`${base}/api/health`, {
    headers: { "X-Forwarded-Proto": "https", Origin: "https://attacker.example" }
  });
  assert.equal(deniedOrigin.status, 200);
  assert.equal(deniedOrigin.headers.get("access-control-allow-origin"), null);
});

test("login rate limiter blocks excess attempts in its configured window", async (t) => {
  const express = require("express");
  const testApp = express();
  const loginLimiter = createRateLimiter({ windowMs: 60_000, limit: 10 });
  testApp.post("/login", loginLimiter, (req, res) => res.sendStatus(200));
  const server = testApp.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    await once(server, "close");
  });
  const url = `http://127.0.0.1:${server.address().port}/login`;
  const statuses = [];

  for (let attempt = 0; attempt < 11; attempt += 1) {
    statuses.push((await fetch(url, { method: "POST" })).status);
  }

  assert.deepEqual(statuses.slice(0, 10), Array(10).fill(200));
  assert.equal(statuses.at(-1), 429);
});

test("successful logins do not count toward the failed-login limit", async (t) => {
  const express = require("express");
  const testApp = express();
  const loginLimiter = createRateLimiter({
    windowMs: 60_000,
    limit: 2,
    skipSuccessfulRequests: true,
    requestWasSuccessful: (_req, res) => res.statusCode !== 401
  });
  testApp.post("/login", loginLimiter, (req, res) => {
    const status = {
      success: 200,
      accountError: 403,
      failure: 401
    }[req.headers["x-login-result"]];
    res.sendStatus(status);
  });
  const server = testApp.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    await once(server, "close");
  });
  const url = `http://127.0.0.1:${server.address().port}/login`;
  const attempt = async (result) => {
    const response = await fetch(url, {
      method: "POST",
      headers: { "X-Login-Result": result }
    });
    await response.arrayBuffer();
    return response.status;
  };

  assert.equal(await attempt("success"), 200);
  assert.equal(await attempt("accountError"), 403);
  assert.equal(await attempt("failure"), 401);
  assert.equal(await attempt("success"), 200);
  assert.equal(await attempt("accountError"), 403);
  assert.equal(await attempt("failure"), 401);
  assert.equal(await attempt("failure"), 429);
});

test("login protection allows a normal user up to 100 incorrect attempts", async (t) => {
  const express = require("express");
  const testApp = express();
  const loginLimiter = createRateLimiter({
    windowMs: LOGIN_WINDOW_MS,
    limit: LOGIN_ATTEMPT_LIMIT,
    skipSuccessfulRequests: true,
    requestWasSuccessful: (_req, res) => res.statusCode !== 401
  });
  testApp.post("/login", loginLimiter, (_req, res) => res.sendStatus(401));
  const server = testApp.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    await once(server, "close");
  });
  const url = `http://127.0.0.1:${server.address().port}/login`;
  let status;

  for (let attempt = 0; attempt < LOGIN_ATTEMPT_LIMIT; attempt += 1) {
    const response = await fetch(url, { method: "POST" });
    await response.arrayBuffer();
    status = response.status;
  }

  assert.equal(status, 401);
  assert.equal((await fetch(url, { method: "POST" })).status, 429);
});

test("production requires a TLS-enabled shared rate-limit store", () => {
  assert.throws(
    () => getRateLimitConfiguration({ NODE_ENV: "production" }),
    /REDIS_URL/
  );
  assert.throws(
    () => getRateLimitConfiguration({
      NODE_ENV: "production",
      REDIS_URL: "redis://redis.example.test"
    }),
    /TLS/
  );
  assert.throws(
    () => getRateLimitConfiguration({
      NODE_ENV: "production",
      REDIS_URL: "rediss://redis.example.test"
    }),
    /authentification/
  );
  assert.deepEqual(
    getRateLimitConfiguration({
      NODE_ENV: "production",
      REDIS_URL: "rediss://motoride:test-password@redis.example.test"
    }),
    { shared: true, url: "rediss://motoride:test-password@redis.example.test" }
  );
});

test("trusted proxy configuration must be explicit and narrowly scoped", () => {
  assert.equal(getTrustedProxySetting("1", true), 1);
  assert.deepEqual(
    getTrustedProxySetting("10.0.0.0/8,2001:db8::/32", true),
    ["10.0.0.0/8", "2001:db8::/32"]
  );
  assert.throws(() => getTrustedProxySetting("*", true), /adresses IP\/CIDR/);
  assert.throws(() => getTrustedProxySetting("0", true), /proxy HTTPS/);
});

test("configured email origin must exactly match an allowed CORS origin", () => {
  assert.doesNotThrow(() => assertApplicationOriginAllowed(
    "https://motoride.example.test",
    "https://motoride.example.test,https://admin.example.test"
  ));
  assert.throws(() => assertApplicationOriginAllowed(
    "https://motoride.example.test",
    "https://other.example.test"
  ), /CORS_ALLOWED_ORIGINS/);
});
