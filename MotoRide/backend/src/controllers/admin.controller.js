
const adminService = require("../services/admin.service");

// ==========================================
// GESTION DES ERREURS
// ==========================================

function handleError(res, error) {
  console.error("Erreur ADMIN :", error);

  const knownErrors = [
    "Identifiant utilisateur invalide.",
    "Utilisateur introuvable.",
    "Vous ne pouvez pas désactiver votre propre compte.",
    "Le statut du compte doit être true ou false.",
    "La modification du compte a échoué."
  ];

  const status = knownErrors.includes(error.message) ? 400 : 500;

  return res.status(status).json({
    message: error.message || "Erreur interne du serveur."
  });
}

// ==========================================
// 1. TOUS LES UTILISATEURS
// ==========================================

async function getAllUsers(req, res) {
  try {
    const users = await adminService.getAllUsers();

    return res.status(200).json({
      message: "Utilisateurs récupérés avec succès.",
      total: users.length,
      users
    });
  } catch (error) {
    return handleError(res, error);
  }
}

// ==========================================
// 2. DÉTAILS D'UN UTILISATEUR
// ==========================================

async function getUserById(req, res) {
  try {
    const user = await adminService.getUserById(req.params.id);

    return res.status(200).json({
      message: "Utilisateur récupéré avec succès.",
      user
    });
  } catch (error) {
    return handleError(res, error);
  }
}

// ==========================================
// 3. ACTIVER / DÉSACTIVER UN COMPTE
// ==========================================

async function updateUserStatus(req, res) {
  try {
    const adminId = req.user.id_utilisateur;

    const result = await adminService.updateUserStatus(
      req.params.id,
      req.body.actif,
      adminId
    );

    return res.status(200).json(result);
  } catch (error) {
    return handleError(res, error);
  }
}

// ==========================================
// 4. TOUS LES CONDUCTEURS
// ==========================================

async function getAllDrivers(req, res) {
  try {
    const drivers = await adminService.getAllDrivers();

    return res.status(200).json({
      message: "Conducteurs récupérés avec succès.",
      total: drivers.length,
      drivers
    });
  } catch (error) {
    return handleError(res, error);
  }
}

// ==========================================
// 5. TOUTES LES COURSES
// ==========================================

async function getAllRides(req, res) {
  try {
    const rides = await adminService.getAllRides();

    return res.status(200).json({
      message: "Courses récupérées avec succès.",
      total: rides.length,
      rides
    });
  } catch (error) {
    return handleError(res, error);
  }
}

// ==========================================
// 6. TOUTES LES ÉVALUATIONS
// ==========================================

async function getAllEvaluations(req, res) {
  try {
    const evaluations = await adminService.getAllEvaluations();

    return res.status(200).json({
      message: "Évaluations récupérées avec succès.",
      total: evaluations.length,
      evaluations
    });
  } catch (error) {
    return handleError(res, error);
  }
}

// ==========================================
// 7. STATISTIQUES GÉNÉRALES
// ==========================================

async function getDashboardStatistics(req, res) {
  try {
    const statistics = await adminService.getDashboardStatistics();

    return res.status(200).json({
      message: "Statistiques récupérées avec succès.",
      statistics
    });
  } catch (error) {
    return handleError(res, error);
  }
}

// ==========================================
// EXPORTER LES FONCTIONS
// ==========================================

module.exports = {
  getAllUsers,
  getUserById,
  updateUserStatus,
  getAllDrivers,
  getAllRides,
  getAllEvaluations,
  getDashboardStatistics
};
