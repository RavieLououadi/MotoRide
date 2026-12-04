const { rateLimit } = require("express-rate-limit");
const { isIP } = require("node:net");
const { RedisStore } = require("rate-limit-redis");
const { createClient } = require("redis");

const LOGIN_ATTEMPT_LIMIT = 100;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function getRateLimitConfiguration(env = process.env) {
  const isProduction = env.NODE_ENV === "production";
  if (isProduction && !env.REDIS_URL) {
    throw new Error("REDIS_URL est obligatoire en production pour partager les limites de tentatives.");
  }
  if (env.REDIS_URL) {
    let redisUrl;
    try {
      redisUrl = new URL(env.REDIS_URL);
    } catch {
      throw new Error("REDIS_URL doit être une URL Redis valide.");
    }
    if (
      !["redis:", "rediss:"].includes(redisUrl.protocol) ||
      !redisUrl.hostname ||
      (isProduction && (
        redisUrl.protocol !== "rediss:" ||
        !redisUrl.password
      ))
    ) {
      throw new Error("REDIS_URL doit utiliser Redis TLS avec authentification en production.");
    }
  }
  return {
    shared: Boolean(env.REDIS_URL),
    url: env.REDIS_URL || null
  };
}

function getTrustedProxySetting(value, isProduction) {
  if (!value) {
    if (isProduction) {
      throw new Error("TRUST_PROXY doit identifier le proxy HTTPS de confiance en production.");
    }
    return false;
  }
  if (/^\d+$/.test(value)) {
    const hops = Number(value);
    if (isProduction && hops < 1) {
      throw new Error("TRUST_PROXY doit approuver au moins le proxy HTTPS de terminaison.");
    }
    return hops;
  }

  const proxies = value.split(",").map((entry) => entry.trim());
  const valid = proxies.length > 0 && proxies.every((entry) => {
    const [address, prefix, extra] = entry.split("/");
    const family = isIP(address);
    const maxPrefix = family === 4 ? 32 : family === 6 ? 128 : -1;
    return extra === undefined &&
      family > 0 &&
      (prefix === undefined ||
        (/^\d+$/.test(prefix) && Number(prefix) <= maxPrefix));
  });
  if (!valid) {
    throw new Error("TRUST_PROXY doit être un nombre de sauts ou une liste d'adresses IP/CIDR explicite.");
  }
  return proxies;
}

function createRateLimiter({
  limit,
  windowMs,
  store,
  skipSuccessfulRequests = false,
  requestWasSuccessful
}) {
  return rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests,
    ...(requestWasSuccessful ? { requestWasSuccessful } : {}),
    ...(store ? { store } : {}),
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({
      message: "Trop de tentatives. Réessayez plus tard."
    })
  });
}

async function connectRedisClient() {
  if (redisClient && !redisClient.isOpen) {
    await redisClient.connect();
  }
}

const configuration = getRateLimitConfiguration();
const redisClient = configuration.shared
  ? createClient({ url: configuration.url })
  : null;
const redisStores = [];

if (redisClient) {
  redisClient.on("error", (error) => {
    console.error("Erreur du stockage partagé des limites de tentatives.", error.code || "UNKNOWN");
  });
}

function createRedisStore(prefix) {
  if (!redisClient) return undefined;

  const store = new RedisStore({
    sendCommand: (...args) => redisClient.sendCommand(args),
    prefix
  });
  let options;
  let initialization;
  const initialize = async () => {
    if (!options) {
      throw new Error("Le limiteur partagé n'est pas initialisé.");
    }
    if (!initialization) {
      initialization = (async () => {
        await connectRedisClient();
        await store.init(options);
      })();
    }
    await initialization;
  };
  const deferredStore = {
    init(rateLimitOptions) {
      options = rateLimitOptions;
    },
    async increment(key) {
      await initialize();
      return store.increment(key);
    },
    async decrement(key) {
      await initialize();
      return store.decrement(key);
    },
    async get(key) {
      await initialize();
      return store.get(key);
    },
    async resetKey(key) {
      await initialize();
      return store.resetKey(key);
    },
    initialize
  };
  redisStores.push(deferredStore);
  return deferredStore;
}

const loginLimiter = createRateLimiter({
  windowMs: LOGIN_WINDOW_MS,
  limit: LOGIN_ATTEMPT_LIMIT,
  skipSuccessfulRequests: true,
  requestWasSuccessful: (_req, res) => res.statusCode !== 401,
  store: createRedisStore("motoride:login:v2:")
});
const accountEmailLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  store: createRedisStore("motoride:account-email:")
});

async function connectRateLimitStore() {
  await connectRedisClient();
  await Promise.all(redisStores.map((store) => store.initialize()));
}

async function closeRateLimitStore() {
  if (redisClient?.isOpen) {
    await redisClient.quit();
  }
}

module.exports = {
  accountEmailLimiter,
  closeRateLimitStore,
  connectRateLimitStore,
  createRateLimiter,
  getRateLimitConfiguration,
  getTrustedProxySetting,
  loginLimiter,
  LOGIN_ATTEMPT_LIMIT,
  LOGIN_WINDOW_MS
};
