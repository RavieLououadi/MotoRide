const bcrypt = require("bcrypt");
const { createHash, randomBytes } = require("node:crypto");
const userRepository = require("../repositories/user.repository");
const emailService = require("./email.service");
const jwt = require("jsonwebtoken");

const TOKEN_PURPOSE = {
  EMAIL_VERIFICATION: "EMAIL_VERIFICATION",
  PASSWORD_RESET: "PASSWORD_RESET"
};

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function createAuthService({
  repository = userRepository,
  email = emailService.createEmailService(),
  passwordHasher = bcrypt,
  jwtModule = jwt,
  env = process.env,
  tokenFactory = () => randomBytes(32).toString("base64url"),
  now = () => Date.now()
} = {}) {
  function createTokenRecord(purpose, lifetimeHours) {
    const token = tokenFactory();
    return {
      token,
      purpose,
      hash: hashToken(token),
      expiresAt: new Date(now() + lifetimeHours * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 19)
        .replace("T", " ")
    };
  }

  async function sendVerification(user) {
    const tokenRecord = createTokenRecord(
      TOKEN_PURPOSE.EMAIL_VERIFICATION,
      24
    );
    await repository.issueAccountToken(
      user.id_utilisateur,
      tokenRecord.purpose,
      tokenRecord.hash,
      tokenRecord.expiresAt
    );
    await email.sendAccountLink({
      to: user.email,
      token: tokenRecord.token,
      purpose: tokenRecord.purpose
    });
  }

  async function sendVerificationForUser(user) {
    email.assertConfigured();
    await sendVerification(user);
  }

  function assertEmailConfigured() {
    email.assertConfigured();
  }

  async function register(data) {
    const {
      nom,
      prenom,
      email: address,
      telephone,
      password,
      role = "CLIENT",
      numero_permis
    } = data ?? {};

    if (
      typeof nom !== "string" ||
      typeof prenom !== "string" ||
      typeof address !== "string" ||
      typeof telephone !== "string" ||
      typeof password !== "string" ||
      !nom.trim() ||
      nom.trim().length > 100 ||
      !prenom.trim() ||
      prenom.trim().length > 100 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.trim()) ||
      address.trim().length > 255 ||
      !telephone.trim() ||
      telephone.trim().length > 20 ||
      password.length < 8 ||
      !["CLIENT", "CONDUCTEUR"].includes(role) ||
      (role === "CONDUCTEUR" &&
        (typeof numero_permis !== "string" ||
          !numero_permis.trim() ||
          numero_permis.trim().length > 50))
    ) {
      const error = new Error("Données d'inscription invalides");
      error.status = 400;
      throw error;
    }

    email.assertConfigured();
    const normalizedEmail = address.trim().toLowerCase();
    const existingUser = await repository.findByEmail(normalizedEmail);

    if (existingUser) {
      const error = new Error("Email déjà utilisé");
      error.status = 409;
      throw error;
    }

    const tokenRecord = createTokenRecord(
      TOKEN_PURPOSE.EMAIL_VERIFICATION,
      24
    );
    const passwordHash = await passwordHasher.hash(password, 12);
    const user = await repository.createUserWithRole(
      {
        nom: nom.trim(),
        prenom: prenom.trim(),
        email: normalizedEmail,
        telephone: telephone.trim(),
        numero_permis: role === "CONDUCTEUR"
          ? numero_permis.trim().toUpperCase()
          : undefined,
        passwordHash
      },
      role,
      {
        hash: tokenRecord.hash,
        expiresAt: tokenRecord.expiresAt
      }
    );

    try {
      await email.sendAccountLink({
        to: user.email,
        token: tokenRecord.token,
        purpose: TOKEN_PURPOSE.EMAIL_VERIFICATION
      });
    } catch (error) {
      error.accountCreated = true;
      throw error;
    }

    return user;
  }

  async function login(data) {
    const { email: address, password } = data ?? {};

    if (
      typeof address !== "string" ||
      typeof password !== "string" ||
      !address.trim() ||
      !password
    ) {
      const error = new Error("Email et mot de passe obligatoires");
      error.status = 400;
      throw error;
    }

    const user = await repository.findByEmail(address.trim().toLowerCase());

    if (!user || !user.actif) {
      const error = new Error("Identifiants incorrects");
      error.status = 401;
      throw error;
    }

    const passwordValid = await passwordHasher.compare(
      password,
      user.mot_passe_hash
    );

    if (!passwordValid) {
      const error = new Error("Identifiants incorrects");
      error.status = 401;
      throw error;
    }

    if (!user.email_verified) {
      const error = new Error("Veuillez confirmer votre adresse e-mail.");
      error.status = 403;
      error.code = "EMAIL_NOT_VERIFIED";
      throw error;
    }

    const roles = await repository.findRoles(user.id_utilisateur);

    if (roles.length !== 1) {
      const error = new Error("Configuration du compte invalide");
      error.status = 403;
      throw error;
    }

    if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) {
      const error = new Error("JWT_SECRET absent ou trop court");
      error.status = 503;
      error.code = "AUTH_NOT_CONFIGURED";
      throw error;
    }

    const token = jwtModule.sign(
      {
        role: roles[0],
        session_version: Number(user.session_version || 0)
      },
      env.JWT_SECRET,
      {
        subject: String(user.id_utilisateur),
        expiresIn: env.JWT_EXPIRES_IN || "1h",
        algorithm: "HS256"
      }
    );

    return {
      token,
      tokenType: "Bearer",
      user: {
        id_utilisateur: user.id_utilisateur,
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        photo_profil: user.photo_profil,
        role: roles[0]
      }
    };
  }

  async function verifyEmail(token) {
    if (typeof token !== "string" || token.length < 32 || token.length > 200) {
      const error = new Error("Lien de confirmation invalide ou expiré.");
      error.status = 400;
      throw error;
    }

    const verified = await repository.verifyEmailToken(hashToken(token));
    if (!verified) {
      const error = new Error("Lien de confirmation invalide ou expiré.");
      error.status = 400;
      throw error;
    }
  }

  async function resendVerification(address) {
    email.assertConfigured();
    if (typeof address !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.trim())) {
      const error = new Error("Adresse e-mail invalide.");
      error.status = 400;
      throw error;
    }
    const user = await repository.findByEmail(address.trim().toLowerCase());
    if (user && !user.email_verified) {
      await sendVerification(user);
    }
  }

  async function requestPasswordReset(address) {
    email.assertConfigured();
    if (typeof address !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.trim())) {
      const error = new Error("Adresse e-mail invalide.");
      error.status = 400;
      throw error;
    }
    const user = await repository.findByEmail(address.trim().toLowerCase());
    if (user && user.actif && user.email_verified) {
      const record = createTokenRecord(TOKEN_PURPOSE.PASSWORD_RESET, 1);
      await repository.issueAccountToken(
        user.id_utilisateur,
        record.purpose,
        record.hash,
        record.expiresAt
      );
      await email.sendAccountLink({
        to: user.email,
        token: record.token,
        purpose: record.purpose
      });
    }
  }

  async function resetPassword(token, password) {
    if (
      typeof token !== "string" ||
      token.length < 32 ||
      token.length > 200 ||
      typeof password !== "string" ||
      password.length < 12
    ) {
      const error = new Error(
        "Lien invalide ou expiré, ou mot de passe trop court (12 caractères minimum)."
      );
      error.status = 400;
      throw error;
    }
    const passwordHash = await passwordHasher.hash(password, 12);
    const changed = await repository.resetPasswordWithToken(
      hashToken(token),
      passwordHash
    );
    if (!changed) {
      const error = new Error("Lien invalide ou expiré.");
      error.status = 400;
      throw error;
    }
  }

  return {
    register,
    login,
    verifyEmail,
    sendVerificationForUser,
    assertEmailConfigured,
    resendVerification,
    requestPasswordReset,
    resetPassword
  };
}

const authService = createAuthService();
authService.createAuthService = createAuthService;
module.exports = authService;
