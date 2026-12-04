const assert = require("node:assert/strict");
const test = require("node:test");
const { createEmailService, getEmailConfiguration } = require("../src/services/email.service");

const smtpEnvironment = {
  SMTP_HOST: "smtp.example.test",
  SMTP_PORT: "587",
  SMTP_SECURE: "false",
  SMTP_USER: "user",
  SMTP_PASSWORD: "password",
  SMTP_FROM: "MotoRide <noreply@example.test>",
  APP_BASE_URL: "https://motoride.example.test",
  NODE_ENV: "production"
};

test("production email configuration requires SMTP and HTTPS links", () => {
  assert.throws(() => getEmailConfiguration({ ...smtpEnvironment, SMTP_PASSWORD: "" }), {
    code: "EMAIL_NOT_CONFIGURED"
  });
  assert.throws(() => getEmailConfiguration({
    ...smtpEnvironment,
    APP_BASE_URL: "http://motoride.example.test"
  }), { code: "EMAIL_NOT_CONFIGURED" });
});

test("account email links use only the configured application origin", async () => {
  const sent = [];
  const service = createEmailService({
    env: smtpEnvironment,
    transportFactory: (config) => ({
      async sendMail(message) {
        sent.push({ config, message });
      }
    })
  });

  await service.sendAccountLink({
    to: "user@example.test",
    token: "single-use-token",
    purpose: "PASSWORD_RESET"
  });

  assert.equal(sent[0].message.to, "user@example.test");
  assert.match(sent[0].message.text, /https:\/\/motoride\.example\.test\/reset-password\?token=/);
  assert.equal(sent[0].config.requireTLS, true);
});
