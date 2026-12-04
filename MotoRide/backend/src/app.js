
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const path = require("path");
const pool = require("./config/database");

const authenticate = require("./middlewares/auth.middleware");
const authorizeRoles = require("./middlewares/role.middleware");
const { getTrustedProxySetting } = require("./middlewares/auth-rate-limits");

const userRoutes = require("./routes/user.routes");
const rideRoutes = require("./routes/ride.routes");
const motoRoutes = require("./routes/moto.routes");
const authRoutes = require("./routes/auth.routes");
const adminRoutes = require("./routes/admin.routes");

const app = express();
const isProduction = process.env.NODE_ENV === "production";

function getAllowedOrigins() {
  const configured = process.env.CORS_ALLOWED_ORIGINS
    ?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (!configured?.length && isProduction) {
    throw new Error("CORS_ALLOWED_ORIGINS doit être configuré en production.");
  }

  const origins = configured?.length
    ? configured
    : [
        "http://localhost:5174",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://127.0.0.1:5174"
      ];

  for (const origin of origins) {
    const parsed = new URL(origin);
    if (
      parsed.origin !== origin ||
      (isProduction && parsed.protocol !== "https:")
    ) {
      throw new Error("Chaque origine CORS doit être une origine HTTPS exacte en production.");
    }
  }

  return new Set(origins);
}

const allowedOrigins = getAllowedOrigins();
app.set(
  "trust proxy",
  getTrustedProxySetting(process.env.TRUST_PROXY, isProduction)
);
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  hsts: isProduction
    ? { maxAge: 31536000, includeSubDomains: true }
    : false
}));

// ==========================================
// MIDDLEWARES
// ==========================================

app.use(cors({
  origin: (origin, callback) => {
    callback(null, !origin || allowedOrigins.has(origin));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: false,
  maxAge: 600
}));

app.use((req, res, next) => {
  if (isProduction && !req.secure) {
    return res.status(426).json({ message: "Une connexion HTTPS est requise." });
  }
  return next();
});

app.use(express.json({ limit: "32kb" }));
app.use(
  "/uploads/profiles",
  express.static(path.join(__dirname, "uploads/profiles"), {
    index: false,
    maxAge: "1d",
    immutable: true,
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
    }
  })
);

// ==========================================
// ROUTES PRINCIPALES
// ==========================================

app.use("/api/rides", rideRoutes);
app.use("/api/users", userRoutes);
app.use("/api/motos", motoRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);

// ==========================================
// VÉRIFICATION DU SERVEUR EXPRESS
// ==========================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "API MotoRide opérationnelle"
  });
});

// ==========================================
// VÉRIFICATION DE LA CONNEXION MYSQL
// ==========================================

app.get("/api/db-test", authenticate, authorizeRoles("ADMIN"), async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT 1 AS connected"
    );

    res.status(200).json({
      status: "OK",
      message: "Connexion MySQL réussie",
      result: rows[0]
    });
  } catch (error) {
    console.error("Échec du contrôle de connexion MySQL.", error.code || "UNKNOWN");

    res.status(500).json({
      message: "Connexion MySQL impossible"
    });
  }
});

// ==========================================
// ROUTE DE TEST CLIENT
// ==========================================

app.get(
  "/api/client/test",
  authenticate,
  authorizeRoles("CLIENT"),
  (req, res) => {
    res.status(200).json({
      message: "Accès client autorisé",
      utilisateur: req.user.id_utilisateur
    });
  }
);

// ==========================================
// ROUTE DE TEST CONDUCTEUR
// ==========================================

app.get(
  "/api/driver/test",
  authenticate,
  authorizeRoles("CONDUCTEUR"),
  (req, res) => {
    res.json({
      message: "Accès conducteur autorisé"
    });
  }
);

// ==========================================
// ROUTE DE TEST ADMINISTRATEUR
// ==========================================

app.get(
  "/api/admin/test",
  authenticate,
  authorizeRoles("ADMIN"),
  (req, res) => {
    res.json({
      message: "Accès administrateur autorisé"
    });
  }
);

// ==========================================
// EXPORTATION
// ==========================================

module.exports = app;
