const assert = require("node:assert/strict");
const test = require("node:test");
const authServiceModule = require("../src/services/auth.service");

function createHarness(overrides = {}) {
  const calls = {
    createdUser: null,
    issuedTokens: [],
    emails: [],
    verifiedHashes: [],
    reset: null
  };
  const repository = {
    async findByEmail() { return null; },
    async createUserWithRole(user, role, token) {
      calls.createdUser = { user, role, token };
      return {
        id_utilisateur: 21,
        email: user.email,
        role,
        email_verified: false
      };
    },
    async issueAccountToken(...args) { calls.issuedTokens.push(args); },
    async verifyEmailToken(hash) {
      calls.verifiedHashes.push(hash);
      return true;
    },
    async resetPasswordWithToken(hash, passwordHash) {
      calls.reset = { hash, passwordHash };
      return true;
    },
    async findRoles() { return ["CLIENT"]; },
    ...overrides.repository
  };
  const email = {
    assertConfigured() {},
    async sendAccountLink(message) { calls.emails.push(message); },
    ...overrides.email
  };
  const passwordHasher = {
    async hash(password) { return `hashed:${password}`; },
    async compare() { return true; },
    ...overrides.passwordHasher
  };
  const authService = authServiceModule.createAuthService({
    repository,
    email,
    passwordHasher,
    env: { JWT_SECRET: "x".repeat(40) },
    tokenFactory: () => "random-one-time-token-value-123456789",
    now: () => Date.UTC(2026, 0, 1)
  });

  return { authService, calls, repository };
}

test("registration persists only a token hash and sends the raw one-time link", async () => {
  const { authService, calls } = createHarness();
  const user = await authService.register({
    nom: "Martin",
    prenom: "Alex",
    email: " Alex@example.test ",
    telephone: "0600000000",
    password: "passphrase123",
    role: "CLIENT"
  });

  assert.equal(user.email_verified, false);
  assert.equal(calls.createdUser.user.email, "alex@example.test");
  assert.equal(calls.createdUser.token.hash.length, 64);
  assert.notEqual(calls.createdUser.token.hash, calls.emails[0].token);
  assert.equal(calls.emails[0].purpose, "EMAIL_VERIFICATION");
  assert.equal(calls.createdUser.token.expiresAt, "2026-01-02 00:00:00");
});

test("driver signup requires and persists a license number", async () => {
  const { authService, calls } = createHarness();
  await assert.rejects(
    authService.register({
      nom: "Martin",
      prenom: "Alex",
      email: "alex@example.test",
      telephone: "0600000000",
      password: "passphrase123",
      role: "CONDUCTEUR"
    }),
    { status: 400 }
  );
  await authService.register({
    nom: "Martin",
    prenom: "Alex",
    email: "alex@example.test",
    telephone: "0600000000",
    password: "passphrase123",
    role: "CONDUCTEUR",
    numero_permis: " ab-123 "
  });
  assert.equal(calls.createdUser.user.numero_permis, "AB-123");
});

test("unconfirmed accounts cannot sign in", async () => {
  const { authService } = createHarness({
    repository: {
      async findByEmail() {
        return {
          id_utilisateur: 21,
          actif: true,
          email_verified: false,
          mot_passe_hash: "stored"
        };
      }
    }
  });

  await assert.rejects(
    authService.login({ email: "alex@example.test", password: "valid-password" }),
    { code: "EMAIL_NOT_VERIFIED", status: 403 }
  );
});

test("email verification consumes only a hash of the supplied token", async () => {
  const { authService, calls } = createHarness();
  await authService.verifyEmail("random-one-time-token-value-123456789");

  assert.equal(calls.verifiedHashes.length, 1);
  assert.notEqual(calls.verifiedHashes[0], "random-one-time-token-value-123456789");
  assert.equal(calls.verifiedHashes[0].length, 64);
});

test("expired or replayed confirmation tokens are rejected", async () => {
  let tokenConsumed = false;
  const { authService } = createHarness({
    repository: {
      async verifyEmailToken() {
        if (tokenConsumed) return false;
        tokenConsumed = true;
        return true;
      }
    }
  });
  const token = "random-one-time-token-value-123456789";

  await authService.verifyEmail(token);
  await assert.rejects(authService.verifyEmail(token), { status: 400 });
});

test("password reset tokens expire after one hour", async () => {
  const { authService, calls } = createHarness({
    repository: {
      async findByEmail() {
        return {
          id_utilisateur: 21,
          email: "alex@example.test",
          actif: true,
          email_verified: true
        };
      }
    }
  });

  await authService.requestPasswordReset("alex@example.test");
  assert.equal(calls.issuedTokens[0][1], "PASSWORD_RESET");
  assert.equal(calls.issuedTokens[0][3], "2026-01-01 01:00:00");
  assert.equal(calls.emails[0].purpose, "PASSWORD_RESET");
});

test("password reset hashes the replacement password and delegates atomic token consumption", async () => {
  const { authService, calls } = createHarness();
  await authService.resetPassword(
    "random-one-time-token-value-123456789",
    "a-long-new-passphrase"
  );

  assert.equal(calls.reset.passwordHash, "hashed:a-long-new-passphrase");
  assert.equal(calls.reset.hash.length, 64);
  await assert.rejects(
    authService.resetPassword("random-one-time-token-value-123456789", "short"),
    { status: 400 }
  );
});

test("a missing SMTP configuration prevents account creation", async () => {
  const { authService, calls } = createHarness({
    email: {
      assertConfigured() {
        const error = new Error("SMTP not configured");
        error.status = 503;
        throw error;
      }
    }
  });

  await assert.rejects(
    authService.register({
      nom: "Martin",
      prenom: "Alex",
      email: "alex@example.test",
      telephone: "0600000000",
      password: "passphrase123",
      role: "CLIENT"
    }),
    { status: 503 }
  );
  assert.equal(calls.createdUser, null);
});
