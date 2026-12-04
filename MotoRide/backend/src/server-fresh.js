#!/usr/bin/env node

require("dotenv").config();

// Purge the Node.js require cache completely
console.log("🧹 Purging Node.js require cache...");
for (const key in require.cache) {
  delete require.cache[key];
}

// Now require the app fresh
const path = require('path');
const appPath = path.resolve(__dirname, './app');
const controllerPath = path.resolve(__dirname, './controllers/ride.controller');
const servicePath = path.resolve(__dirname, './services/ride.service');
const repoPath = path.resolve(__dirname, './repositories/ride.repository');

if (require.cache[appPath]) delete require.cache[appPath];
if (require.cache[controllerPath]) delete require.cache[controllerPath];
if (require.cache[servicePath]) delete require.cache[servicePath];
if (require.cache[repoPath]) delete require.cache[repoPath];

console.log("✓ Cache cleared\n");

// Load fresh
const app = require("./app");
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";

async function startServer() {
  const { connectRateLimitStore, closeRateLimitStore } = require("./src/middlewares/auth-rate-limits");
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
