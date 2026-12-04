
const userRepository = require("../repositories/user.repository");
const authService = require("./auth.service");

// Consulter son profil
async function getProfile(userId) {
  const user = await userRepository.findById(userId);

  if (!user) {
    const error = new Error("Utilisateur introuvable");
    error.status = 404;
    throw error;
  }

  return user;
}

// Modifier les informations personnelles
async function updateProfile(userId, data) {
  const { nom, prenom, email, telephone } = data ?? {};

  if (
    typeof nom !== "string" ||
    typeof prenom !== "string" ||
    typeof email !== "string" ||
    typeof telephone !== "string" ||
    !nom.trim() ||
    !prenom.trim() ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    !telephone.trim()
  ) {
    const error = new Error("Informations du profil invalides");
    error.status = 400;
    throw error;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const currentUser = await userRepository.findById(userId);

  if (!currentUser) {
    const error = new Error("Utilisateur introuvable");
    error.status = 404;
    throw error;
  }

  const emailChanged = currentUser.email.toLowerCase() !== normalizedEmail;

  const existingUser = await userRepository.findByEmail(
    normalizedEmail
  );

  if (
    existingUser &&
    String(existingUser.id_utilisateur) !== String(userId)
  ) {
    const error = new Error("Cette adresse email est déjà utilisée");
    error.status = 409;
    throw error;
  }

  if (emailChanged) {
    authService.assertEmailConfigured();
  }

  const user = await userRepository.updateProfile(userId, {
    nom: nom.trim(),
    prenom: prenom.trim(),
    email: normalizedEmail,
    telephone: telephone.trim()
  });

  if (!user) {
    const error = new Error("Utilisateur introuvable");
    error.status = 404;
    throw error;
  }

  if (emailChanged) {
    await authService.sendVerificationForUser({
      id_utilisateur: userId,
      email: normalizedEmail
    });
  }

  return user;
}

async function updateProfilePhoto(userId, photoPath) {
  const currentUser = await userRepository.findById(userId);

  if (!currentUser) {
    const error = new Error("Utilisateur introuvable");
    error.status = 404;
    throw error;
  }

  if (
    photoPath !== null &&
    (typeof photoPath !== "string" ||
      !/^\/uploads\/profiles\/[0-9a-f-]+\.(jpg|png|webp)$/i.test(photoPath))
  ) {
    const error = new Error("Chemin de photo invalide");
    error.status = 400;
    throw error;
  }

  const user = await userRepository.updateProfilePhoto(userId, photoPath);

  if (!user) {
    const error = new Error("Utilisateur introuvable");
    error.status = 404;
    throw error;
  }

  return {
    user,
    previousPhoto: currentUser.photo_profil
  };
}

// Vérifier que l'utilisateur est bien un conducteur
async function checkDriver(userId) {
  const roles = await userRepository.findRoles(userId);

  if (!roles.includes("CONDUCTEUR")) {
    const error = new Error("Conducteur introuvable");
    error.status = 404;
    throw error;
  }
}

// Modifier le numéro de permis
async function updateDriverLicense(userId, numeroPermis) {
  if (
    typeof numeroPermis !== "string" ||
    !numeroPermis.trim()
  ) {
    const error = new Error("Numéro de permis invalide");
    error.status = 400;
    throw error;
  }

  await checkDriver(userId);

  const normalizedLicense = numeroPermis.trim().toUpperCase();

  const user = await userRepository.updateDriverLicense(
    userId,
    normalizedLicense
  );

  return user || getProfile(userId);
}

// Modifier la disponibilité du conducteur
async function updateDriverAvailability(userId, disponibilite) {
  const allowedStatuses = ["DISPONIBLE", "HORS_LIGNE"];

  if (
    typeof disponibilite !== "string" ||
    !allowedStatuses.includes(disponibilite)
  ) {
    const error = new Error(
      "Disponibilité invalide. Valeurs autorisées : DISPONIBLE ou HORS_LIGNE"
    );
    error.status = 400;
    throw error;
  }

  await checkDriver(userId);

  // Empêcher le conducteur de passer hors ligne pendant une course
  if (disponibilite === "HORS_LIGNE") {
    const activeRide = await userRepository.hasActiveRide(userId);

    if (activeRide) {
      const error = new Error(
        "Impossible de passer hors ligne pendant une course en cours"
      );
      error.status = 409;
      throw error;
    }
  }

  const user = await userRepository.updateDriverAvailability(
    userId,
    disponibilite
  );

  return user || getProfile(userId);
}

module.exports = {
  getProfile,
  updateProfile,
  updateProfilePhoto,
  updateDriverLicense,
  updateDriverAvailability
};
