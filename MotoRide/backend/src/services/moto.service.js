
const motoRepository = require("../repositories/moto.repository");

function businessError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

// ==========================================
// 1. VALIDATIONS GÉNÉRALES
// ==========================================

function validateId(value, label = "Identifiant") {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw businessError(`${label} invalide.`);
  }

  return id;
}

// ==========================================
// 2. FONCTIONS CONDUCTEUR
// ==========================================

// Déposer les justificatifs de la moto
async function submitMotoDocuments(driverId, carteGrise, permis, assurance) {
  const id = validateId(driverId, "Identifiant du conducteur");

  if (!carteGrise || !permis || !assurance) {
    throw businessError(
      "La carte grise, le permis et l'attestation d'assurance sont obligatoires."
    );
  }

  try {
    return await motoRepository.createMotoRequest(
      id,
      carteGrise.filename,
      permis.filename,
      assurance.filename
    );
  } catch (error) {
    if (error.code === "MOTO_REQUEST_PENDING") {
      throw businessError(
        "Vous avez déjà une demande de validation en attente.",
        409
      );
    }
    if (error.code === "CONDUCTEUR_NOT_FOUND") {
      throw businessError("Conducteur introuvable.", 404);
    }
    throw error;
  }
}

// Consulter les demandes du conducteur
async function getDriverMotoRequests(driverId) {
  const id = validateId(driverId, "Identifiant du conducteur");

  return await motoRepository.getDriverMotoRequests(id);
}

// Consulter les motos validées du conducteur
async function getDriverValidatedMotos(driverId) {
  const id = validateId(driverId, "Identifiant du conducteur");

  return await motoRepository.getDriverValidatedMotos(id);
}

// ==========================================
// 3. FONCTIONS ADMINISTRATEUR
// ==========================================

// Consulter toutes les demandes de motos
async function getAdminMotoRequests() {
  return await motoRepository.getAdminMotoRequests();
}

// Consulter une demande précise
async function getMotoRequestById(requestId) {
  const id = validateId(requestId, "Identifiant de la demande");

  const request = await motoRepository.getMotoRequestById(id);

  if (!request) {
    throw businessError("Demande de moto introuvable.", 404);
  }

  return request;
}

// ==========================================
// 4. VALIDER UNE DEMANDE DE MOTO
// ==========================================

async function validateMotoRequest(requestId, motoData) {
  const id = validateId(requestId, "Identifiant de la demande");

  if (!motoData || typeof motoData !== "object") {
    throw businessError("Les informations de la moto sont obligatoires.");
  }

  const marque = typeof motoData.marque === "string" ? motoData.marque.trim() : "";
  const modele = typeof motoData.modele === "string" ? motoData.modele.trim() : "";
  const immatriculation = typeof motoData.immatriculation === "string"
    ? motoData.immatriculation.trim().toUpperCase().replace(/\s+/g, " ")
    : "";
  const couleur = typeof motoData.couleur === "string" ? motoData.couleur.trim() : "";
  const annee = Number(motoData.annee);
  const verification = motoData.verification_documentaire;
  const controls = verification?.controles;

  if (
    verification?.documents_verifies !== true ||
    !controls ||
    !Object.values(controls).every((checked) => checked === true)
  ) {
    throw businessError(
      "Le contrôle manuel des trois documents est obligatoire avant la validation."
    );
  }

  if (!marque || !modele || !immatriculation || !couleur) {
    throw businessError(
      "Tous les champs de la moto sont obligatoires."
    );
  }

  if (marque.length > 100) {
    throw businessError("La marque ne doit pas dépasser 100 caractères.");
  }

  if (modele.length > 100) {
    throw businessError("Le modèle ne doit pas dépasser 100 caractères.");
  }

  if (immatriculation.length > 30) {
    throw businessError(
      "L'immatriculation ne doit pas dépasser 30 caractères."
    );
  }
  if (!/^[A-Z0-9 -]+$/.test(immatriculation)) {
    throw businessError("Le format de l'immatriculation est invalide.");
  }

  if (couleur.length > 50) {
    throw businessError("La couleur ne doit pas dépasser 50 caractères.");
  }

  const currentYear = new Date().getFullYear();

  if (
    !Number.isInteger(annee) ||
    annee < 1900 ||
    annee > currentYear + 1
  ) {
    throw businessError("L'année de la moto est invalide.");
  }

  const request = await motoRepository.getMotoRequestById(id);

  if (!request) {
    throw businessError("Demande de moto introuvable.", 404);
  }

  if (request.statut !== "EN_ATTENTE") {
    throw businessError("Cette demande a déjà été traitée.");
  }

  return await motoRepository.validateMotoRequest(id, {
    marque,
    modele,
    immatriculation,
    annee,
    couleur,
    verification_documentaire: verification,
    verifie_par: Number(motoData.verifie_par)
  });
}

// ==========================================
// 5. REFUSER UNE DEMANDE DE MOTO
// ==========================================

async function refuseMotoRequest(requestId, reason) {
  const id = validateId(requestId, "Identifiant de la demande");

  const motif = String(reason || "").trim();

  if (!motif) {
    throw businessError("Le motif du refus est obligatoire.");
  }

  if (motif.length > 2000) {
    throw businessError("Le motif du refus est trop long.");
  }

  const request = await motoRepository.getMotoRequestById(id);

  if (!request) {
    throw businessError("Demande de moto introuvable.", 404);
  }

  if (request.statut !== "EN_ATTENTE") {
    throw businessError("Cette demande a déjà été traitée.");
  }

  const refused = await motoRepository.refuseMotoRequest(id, motif);

  if (!refused) {
    throw businessError(
      "Impossible de refuser cette demande. Elle a peut-être déjà été traitée."
    );
  }

  return {
    id_demande_moto: id,
    statut: "REFUSEE",
    motif_refus: motif
  };
}

// ==========================================
// 6. EXPORTER LES FONCTIONS
// ==========================================

module.exports = {
  // Conducteur
  submitMotoDocuments,
  getDriverMotoRequests,
  getDriverValidatedMotos,

  // Administrateur
  getAdminMotoRequests,
  getMotoRequestById,
  validateMotoRequest,
  refuseMotoRequest
};
