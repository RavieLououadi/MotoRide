
const adminRepository = require("../repositories/admin.repository");

// ==========================================
// 1. RÉCUPÉRER TOUS LES UTILISATEURS
// ==========================================

async function getAllUsers() {
  return await adminRepository.getAllUsers();
}

// ==========================================
// 2. RÉCUPÉRER UN UTILISATEUR
// ==========================================

async function getUserById(userId) {
  const id = Number(userId);

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Identifiant utilisateur invalide.");
  }

  const user = await adminRepository.getUserById(id);

  if (!user) {
    throw new Error("Utilisateur introuvable.");
  }

  return user;
}

// ==========================================
// 3. ACTIVER OU DÉSACTIVER UN COMPTE
// ==========================================

async function updateUserStatus(userId, actif, adminId) {
  const id = Number(userId);
  const currentAdminId = Number(adminId);

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Identifiant utilisateur invalide.");
  }

  if (typeof actif !== "boolean") {
    throw new Error("Le statut du compte doit être true ou false.");
  }

  // Empêcher l'administrateur de désactiver son propre compte
  if (id === currentAdminId) {
    throw new Error("Vous ne pouvez pas désactiver votre propre compte.");
  }

  const user = await adminRepository.getUserById(id);

  if (!user) {
    throw new Error("Utilisateur introuvable.");
  }

  const updated = await adminRepository.updateUserStatus(id, actif);

  if (!updated) {
    throw new Error("La modification du compte a échoué.");
  }

  return {
    message: actif
      ? "Compte activé avec succès."
      : "Compte désactivé avec succès.",
    id_utilisateur: id,
    actif
  };
}

// ==========================================
// 4. RÉCUPÉRER TOUS LES CONDUCTEURS
// ==========================================

async function getAllDrivers() {
  return await adminRepository.getAllDrivers();
}

// ==========================================
// 5. RÉCUPÉRER TOUTES LES COURSES
// ==========================================

async function getAllRides() {
  return await adminRepository.getAllRides();
}

// ==========================================
// 6. RÉCUPÉRER TOUTES LES ÉVALUATIONS
// ==========================================

async function getAllEvaluations() {
  return await adminRepository.getAllEvaluations();
}

// ==========================================
// 7. RÉCUPÉRER LES STATISTIQUES
// ==========================================

async function getDashboardStatistics() {
  return await adminRepository.getDashboardStatistics();
}

// ==========================================
// 8. EXPORTER LES FONCTIONS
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
