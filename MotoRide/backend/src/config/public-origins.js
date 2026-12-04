function assertApplicationOriginAllowed(appBaseUrl, configuredOrigins) {
  const appOrigin = new URL(appBaseUrl).origin;
  const allowedOrigins = configuredOrigins
    .split(",")
    .map((origin) => origin.trim());

  if (!allowedOrigins.includes(appOrigin)) {
    throw new Error("APP_BASE_URL doit correspondre à une origine de CORS_ALLOWED_ORIGINS.");
  }
}

module.exports = { assertApplicationOriginAllowed };
