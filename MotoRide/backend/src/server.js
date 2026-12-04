require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");
const {
  closeRateLimitStore,
  connectRateLimitStore
} = require("./middlewares/auth-rate-limits");
const { assertApplicationOriginAllowed } =
  require("./config/public-origins");

if (process.env.NODE_ENV === "production") {
  const required = [
    "DB_HOST",
    "DB_USER",
    "DB_PASSWORD",
    "DB_NAME",
    "JWT_SECRET",
    "CORS_ALLOWED_ORIGINS",
    "TRUST_PROXY",
    "DB_SSL_CA"
  ];
  const missing = required.filter((name) => !process.env[name]);

  if (missing.length) {
    throw new Error(
      `Configuration de production manquante : ${missing.join(", ")}`
    );
  }
  if (process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET doit contenir au moins 32 caractères.");
  }
  if (
    !path.isAbsolute(process.env.DB_SSL_CA) ||
    !fs.existsSync(process.env.DB_SSL_CA)
  ) {
    throw new Error("DB_SSL_CA doit désigner un certificat CA local valide.");
  }
  const emailConfiguration =
    require("./services/email.service").getEmailConfiguration();
  assertApplicationOriginAllowed(
    emailConfiguration.baseUrl,
    process.env.CORS_ALLOWED_ORIGINS
  );
}

const app = require("./app");
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";

async function startServer() {
  await connectRateLimitStore();
  const server = app.listen(PORT, HOST, () => {
    console.log(`API MotoRide démarrée sur le port ${PORT}.`);
  });
  server.on("close", () => {
    closeRateLimitStore().catch((error) => {
      console.error("Fermeture du stockage des limites impossible.", error.code || "UNKNOWN");
    });
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Démarrage de l'API impossible.", error.code || error.message);
    process.exitCode = 1;
  });
}

module.exports = { startServer };
