const assert = require("node:assert/strict");
const test = require("node:test");
const jwt = require("jsonwebtoken");
const authenticateModule = require("../src/middlewares/auth.middleware");

const originalJwtSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = "test-only-jwt-secret";

test.after(() => {
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
});

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

async function authenticateWithState(
  account,
  {
    role = "CLIENT",
    tokenSessionVersion = account?.session_version ?? 0,
    repositoryError
  } = {}
) {
  const logger = { error() {} };
  const authenticate = authenticateModule.createAuthenticate({
    repository: {
      async findAuthenticationState() {
        if (repositoryError) {
          throw repositoryError;
        }

        return account;
      }
    },
    logger
  });
  const token = jwt.sign(
    { role, session_version: tokenSessionVersion },
    process.env.JWT_SECRET,
    { subject: "42", expiresIn: "5m", algorithm: "HS256" }
  );
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = createResponse();
  let nextCalled = false;

  await authenticate(req, res, () => {
    nextCalled = true;
  });

  return { req, res, nextCalled };
}

test("rejects a valid token when its account has been deactivated", async () => {
  const result = await authenticateWithState({
    actif: false,
    session_version: 0,
    roles: ["CLIENT"]
  });

  assert.equal(result.res.statusCode, 401);
  assert.equal(result.nextCalled, false);
});

test("rejects tokens whose role no longer matches the account", async () => {
  const result = await authenticateWithState(
    { actif: true, session_version: 0, roles: ["CONDUCTEUR"] },
    { role: "CLIENT" }
  );

  assert.equal(result.res.statusCode, 401);
  assert.equal(result.nextCalled, false);
});

test("revokes existing JWTs when the session version changes", async () => {
  const result = await authenticateWithState(
    { actif: true, session_version: 1, roles: ["CLIENT"] },
    { tokenSessionVersion: 0 }
  );
  assert.equal(result.res.statusCode, 401);
  assert.equal(result.nextCalled, false);
});

test("rejects accounts with missing or ambiguous roles", async () => {
  for (const roles of [undefined, [], ["CLIENT", "ADMIN"]]) {
    const result = await authenticateWithState({
      actif: true,
      session_version: 0,
      roles
    });

    assert.equal(result.res.statusCode, 401);
    assert.equal(result.nextCalled, false);
  }
});

test("returns 401 when no bearer token is supplied", async () => {
  const authenticate = authenticateModule.createAuthenticate({
    repository: {
      async findAuthenticationState() {
        assert.fail("account lookup must not run without a token");
      }
    }
  });
  const res = createResponse();

  await authenticate({ headers: {} }, res, () => {
    assert.fail("next must not run without a token");
  });

  assert.equal(res.statusCode, 401);
});

test("allows an active account when the current database role matches the token", async () => {
  const result = await authenticateWithState({
    actif: true,
    session_version: 0,
    roles: ["CLIENT"]
  });

  assert.equal(result.res.statusCode, 200);
  assert.equal(result.nextCalled, true);
  assert.deepEqual(result.req.user, {
    id_utilisateur: "42",
    role: "CLIENT"
  });
});

test("fails closed when the account status cannot be checked", async () => {
  const result = await authenticateWithState(null, {
    repositoryError: new Error("database details must not be returned")
  });

  assert.equal(result.res.statusCode, 500);
  assert.deepEqual(result.res.body, { message: "Erreur interne du serveur" });
  assert.equal(result.nextCalled, false);
});
