const nodemailer = require("nodemailer");

function getEmailConfiguration(env = process.env) {
  const required = [
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASSWORD",
    "SMTP_FROM",
    "APP_BASE_URL"
  ];
  const missing = required.filter((name) => !env[name]);

  if (missing.length) {
    const error = new Error("Le service d'email n'est pas configuré.");
    error.status = 503;
    error.code = "EMAIL_NOT_CONFIGURED";
    throw error;
  }

  const port = Number(env.SMTP_PORT);
  let baseUrl;

  try {
    baseUrl = new URL(env.APP_BASE_URL);
  } catch {
    const error = new Error("APP_BASE_URL invalide.");
    error.status = 503;
    error.code = "EMAIL_NOT_CONFIGURED";
    throw error;
  }

  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    !["true", "false"].includes(env.SMTP_SECURE || "false") ||
    /[\r\n]/.test(env.SMTP_FROM) ||
    baseUrl.username ||
    baseUrl.password ||
    baseUrl.search ||
    baseUrl.hash ||
    !["http:", "https:"].includes(baseUrl.protocol) ||
    (env.NODE_ENV === "production" && baseUrl.protocol !== "https:")
  ) {
    const error = new Error("Configuration email ou URL publique invalide.");
    error.status = 503;
    error.code = "EMAIL_NOT_CONFIGURED";
    throw error;
  }

  return {
    host: env.SMTP_HOST,
    port,
    secure: env.SMTP_SECURE === "true",
    user: env.SMTP_USER,
    password: env.SMTP_PASSWORD,
    from: env.SMTP_FROM,
    baseUrl: baseUrl.origin
  };
}

function createEmailService({
  env = process.env,
  transportFactory = nodemailer.createTransport
} = {}) {
  function getConfiguration() {
    return getEmailConfiguration(env);
  }

  function createTransport(config) {
    return transportFactory({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.password
      },
      requireTLS: !config.secure
    });
  }

  async function sendAccountLink({ to, token, purpose }) {
    const config = getConfiguration();
    const path = purpose === "EMAIL_VERIFICATION"
      ? "/verify-email"
      : "/reset-password";
    const url = new URL(path, `${config.baseUrl}/`);
    url.searchParams.set("token", token);
    const isVerification = purpose === "EMAIL_VERIFICATION";
    const action = isVerification
      ? "Confirmer mon adresse e-mail"
      : "Réinitialiser mon mot de passe";
    const subject = isVerification
      ? "Confirmez votre adresse e-mail MotoRide"
      : "Réinitialisation de votre mot de passe MotoRide";

    try {
      await createTransport(config).sendMail({
        from: config.from,
        to,
        subject,
        text: `${action} : ${url.toString()}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.`,
        html: `<p>Pour continuer, <a href="${url.toString()}">${action}</a>.</p><p>Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.</p>`
      });
    } catch {
      const error = new Error("L'envoi de l'e-mail a échoué.");
      error.status = 503;
      error.code = "EMAIL_DELIVERY_FAILED";
      throw error;
    }
  }

  return {
    assertConfigured: getConfiguration,
    sendAccountLink
  };
}

module.exports = {
  createEmailService,
  getEmailConfiguration
};
