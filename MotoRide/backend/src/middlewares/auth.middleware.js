
const jwt = require("jsonwebtoken");
const userRepository = require("../repositories/user.repository");

function createAuthenticate({
  repository = userRepository,
  jwtModule = jwt,
  logger = console
} = {}) {
  return async function authenticate(req, res, next) {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Jeton d'authentification manquant"
      });
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        message: "Jeton manquant"
      });
    }

    let decoded;

    try {
      if (!process.env.JWT_SECRET) {
        logger.error("JWT_SECRET non configuré");
        return res.status(500).json({
          message: "Erreur interne du serveur"
        });
      }

      decoded = jwtModule.verify(
        token,
        process.env.JWT_SECRET,
        { algorithms: ["HS256"] }
      );
    } catch (error) {
      if (
        error.name === "TokenExpiredError" ||
        error.name === "JsonWebTokenError" ||
        error.name === "NotBeforeError"
      ) {
        return res.status(401).json({
          message: "Jeton invalide ou expiré"
        });
      }

      logger.error("Erreur pendant la vérification du jeton.");
      return res.status(500).json({
        message: "Erreur interne du serveur"
      });
    }

    if (
      !decoded ||
      typeof decoded !== "object" ||
      typeof decoded.sub !== "string" ||
      !decoded.sub ||
      typeof decoded.role !== "string" ||
      !Number.isSafeInteger(decoded.session_version)
    ) {
      return res.status(401).json({
        message: "Jeton invalide ou expiré"
      });
    }

    try {
      const account = await repository.findAuthenticationState(decoded.sub);

      if (
        !account ||
        !account.actif ||
        !Array.isArray(account.roles) ||
        account.session_version !== decoded.session_version ||
        account.roles.length !== 1 ||
        account.roles[0] !== decoded.role
      ) {
        return res.status(401).json({
          message: "Authentification invalide ou compte inactif"
        });
      }

      req.user = {
        id_utilisateur: decoded.sub,
        role: account.roles[0]
      };

      return next();
    } catch {
      logger.error("Erreur pendant la vérification de l'état du compte.");
      return res.status(500).json({
        message: "Erreur interne du serveur"
      });
    }
  };
}

const authenticate = createAuthenticate();
authenticate.createAuthenticate = createAuthenticate;

module.exports = authenticate;
