
const authService = require("../services/auth.service");

async function register(req, res) {
  try {
    const user = await authService.register(req.body);

    return res.status(201).json({
      message: "Compte créé. Consultez votre boîte e-mail pour le confirmer.",
      user
    });

  } catch (error) {
    const status =
      error.code === "ER_DUP_ENTRY"
        ? 409
        : error.status || 500;

    if (status === 500 || error.code === "EMAIL_DELIVERY_FAILED") {
      console.error("Échec du processus d'inscription.");
    }

    return res.status(status).json({
      message: error.accountCreated
        ? "Le compte a été créé, mais l'e-mail de confirmation n'a pas pu être envoyé. Demandez un nouvel e-mail."
        : status === 500
          ? "Erreur interne du serveur"
          : error.message
    });
  }
}



async function login(req, res) {
  try {
    const result = await authService.login(req.body);

    return res.status(200).json({
      message: "Connexion réussie",
      ...result
    });

  } catch (error) {
    const status = error.status || 500;

    if (status === 500) {
      console.error("Échec de connexion.");
    }

    return res.status(status).json({
      message: status === 500
        ? "Erreur interne du serveur"
        : error.message
    });
  }
}

async function verifyEmail(req, res) {
  try {
    await authService.verifyEmail(req.body?.token);
    return res.status(200).json({
      message: "Adresse e-mail confirmée. Vous pouvez vous connecter."
    });
  } catch (error) {
    if (error.status === 400) {
      return res.status(400).json({ message: error.message });
    }
    console.error("Échec de confirmation de l'adresse e-mail.");
    return res.status(500).json({ message: "Erreur interne du serveur" });
  }
}

async function resendVerification(req, res) {
  try {
    await authService.resendVerification(req.body?.email);
    return res.status(200).json({
      message: "Si cette adresse est associée à un compte non confirmé, un e-mail sera envoyé."
    });
  } catch (error) {
    if ([400, 503].includes(error.status)) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error("Échec de la demande de renvoi de confirmation.");
    return res.status(500).json({ message: "Erreur interne du serveur" });
  }
}

async function requestPasswordReset(req, res) {
  try {
    await authService.requestPasswordReset(req.body?.email);
    return res.status(200).json({
      message: "Si cette adresse est associée à un compte confirmé, un e-mail de réinitialisation sera envoyé."
    });
  } catch (error) {
    if ([400, 503].includes(error.status)) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error("Échec de la demande de réinitialisation.");
    return res.status(500).json({ message: "Erreur interne du serveur" });
  }
}

async function resetPassword(req, res) {
  try {
    await authService.resetPassword(req.body?.token, req.body?.password);
    return res.status(200).json({
      message: "Mot de passe modifié. Vos sessions existantes ont été révoquées."
    });
  } catch (error) {
    if (error.status === 400) {
      return res.status(400).json({ message: error.message });
    }
    console.error("Échec de la réinitialisation du mot de passe.");
    return res.status(500).json({ message: "Erreur interne du serveur" });
  }
}

module.exports = {
  register,
  login,
  verifyEmail,
  resendVerification,
  requestPasswordReset,
  resetPassword
};
