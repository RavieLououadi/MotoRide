
const rideRepository = require("../repositories/ride.repository");
const pricingService = require("./pricing.service");

// ==========================================
// 1. CONSTRUIRE UNE ERREUR MÉTIER
// ==========================================

function businessError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

// ==========================================
// 2. VALIDER UNE POSITION GPS
// ==========================================

function validatePosition(position, label) {
  if (!position || typeof position !== "object") {
    throw businessError(`Position ${label} invalide`);
  }

  const { adresse, latitude, longitude } = position;

  if (
    typeof adresse !== "string" ||
    adresse.trim().length === 0 ||
    adresse.trim().length > 255
  ) {
    throw businessError(`Adresse ${label} invalide`);
  }

  if (
    typeof latitude !== "number" ||
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90
  ) {
    throw businessError(`Latitude ${label} invalide`);
  }

  if (
    typeof longitude !== "number" ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw businessError(`Longitude ${label} invalide`);
  }

  return {
    adresse: adresse.trim(),
    latitude,
    longitude
  };
}

// ==========================================
// 3. CRÉER UNE NOUVELLE DEMANDE DE COURSE
// ==========================================

async function createRide(data) {
  const { id_client, depart, destination } = data;
  const clientId = Number(id_client);

  if (!Number.isSafeInteger(clientId) || clientId <= 0) {
    throw businessError("Identifiant client invalide");
  }

  const positionDepart = validatePosition(depart, "de départ");
  const positionDestination = validatePosition(destination, "de destination");

  if (
    positionDepart.latitude === positionDestination.latitude &&
    positionDepart.longitude === positionDestination.longitude
  ) {
    throw businessError(
      "Le départ et la destination doivent être différents"
    );
  }

  const exists = await rideRepository.clientExists(clientId);

  if (!exists) {
    throw businessError("Client introuvable", 404);
  }

  const estimate = await pricingService.estimateTrip(
    positionDepart,
    positionDestination
  );

  return await rideRepository.createRideWithPositions({
    id_client: clientId,
    depart: positionDepart,
    destination: positionDestination,
    estimate
  });
}

// ESTIMER LE TRAJET AVANT CONFIRMATION
async function estimateRide(data) {
  const positionDepart = validatePosition(data?.depart, "de départ");
  const positionDestination = validatePosition(
    data?.destination,
    "de destination"
  );

  if (
    positionDepart.latitude === positionDestination.latitude &&
    positionDepart.longitude === positionDestination.longitude
  ) {
    throw businessError(
      "Le départ et la destination doivent être différents"
    );
  }

  return await pricingService.estimateTrip(
    positionDepart,
    positionDestination
  );
}

// AJOUTER LA PROGRESSION AU TRAJET
function withProgress(ride) {
  return { ...ride, suivi: pricingService.computeProgress(ride) };
}

// METTRE À JOUR LA POSITION DU CONDUCTEUR
async function updateDriverPosition(rideId, driverId, body) {
  const idCourse = Number(rideId);
  const idConducteur = Number(driverId);
  const latitude = body?.latitude;
  const longitude = body?.longitude;

  if (!Number.isSafeInteger(idCourse) || idCourse <= 0) {
    throw businessError("Identifiant de course invalide");
  }

  if (!Number.isSafeInteger(idConducteur) || idConducteur <= 0) {
    throw businessError("Identifiant conducteur invalide");
  }

  if (
    typeof latitude !== "number" ||
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    typeof longitude !== "number" ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw businessError("Position du conducteur invalide");
  }

  const updated = await rideRepository.updateDriverPosition(
    idCourse,
    idConducteur,
    latitude,
    longitude
  );

  if (!updated) {
    throw businessError(
      "Impossible de mettre à jour la position : course non active pour ce conducteur.",
      409
    );
  }

  return { id_course: idCourse, latitude, longitude };
}

// ==========================================
// 4. RÉCUPÉRER L'HISTORIQUE DES COURSES CLIENT
// ==========================================

async function getRideHistory(id_client) {
  const clientId = Number(id_client);

  if (!Number.isSafeInteger(clientId) || clientId <= 0) {
    throw businessError("Identifiant client invalide");
  }

  const exists = await rideRepository.clientExists(clientId);

  if (!exists) {
    throw businessError("Client introuvable", 404);
  }

  return await rideRepository.getRideHistory(clientId);
}

// ==========================================
// 5. RÉCUPÉRER LES DÉTAILS D'UNE COURSE
// ==========================================

async function getRideDetails(rideId, clientId) {
  const idCourse = Number(rideId);
  const idClient = Number(clientId);

  if (!Number.isSafeInteger(idCourse) || idCourse <= 0) {
    throw businessError("Identifiant de course invalide");
  }

  if (!Number.isSafeInteger(idClient) || idClient <= 0) {
    throw businessError("Identifiant client invalide");
  }

  const exists = await rideRepository.clientExists(idClient);

  if (!exists) {
    throw businessError("Client introuvable", 404);
  }

  const ride = await rideRepository.getRideDetails(idCourse, idClient);

  if (!ride) {
    throw businessError(
      "Course introuvable ou vous n'avez pas accès à cette course",
      404
    );
  }

  return withProgress(ride);
}

// ==========================================
// 6. RÉCUPÉRER LES COURSES DISPONIBLES
// ==========================================

async function getAvailableRides() {
  return await rideRepository.getAvailableRides();
}

// ==========================================
// 7. RÉCUPÉRER LES COURSES DU CONDUCTEUR
// ==========================================

async function getDriverRides(driverId) {
  const idConducteur = Number(driverId);

  if (!Number.isSafeInteger(idConducteur) || idConducteur <= 0) {
    throw businessError("Identifiant conducteur invalide");
  }

  const exists = await rideRepository.driverExists(idConducteur);

  if (!exists) {
    throw businessError("Conducteur introuvable", 404);
  }

  const rides = await rideRepository.getDriverRides(idConducteur);

  return rides.map(withProgress);
}

// ==========================================
// 8. RÉCUPÉRER L'HISTORIQUE DU CONDUCTEUR
// ==========================================

async function getDriverRideHistory(driverId) {
  const idConducteur = Number(driverId);

  if (!Number.isSafeInteger(idConducteur) || idConducteur <= 0) {
    throw businessError("Identifiant conducteur invalide");
  }

  const exists = await rideRepository.driverExists(idConducteur);

  if (!exists) {
    throw businessError("Conducteur introuvable", 404);
  }

  return await rideRepository.getDriverRideHistory(idConducteur);
}

// ==========================================
// 9. RÉCUPÉRER LES ÉVALUATIONS DU CONDUCTEUR
// ==========================================

async function getDriverEvaluations(driverId) {
  const idConducteur = Number(driverId);

  if (!Number.isSafeInteger(idConducteur) || idConducteur <= 0) {
    throw businessError("Identifiant conducteur invalide");
  }

  const exists = await rideRepository.driverExists(idConducteur);

  if (!exists) {
    throw businessError("Conducteur introuvable", 404);
  }

  return await rideRepository.getDriverEvaluations(idConducteur);
}

// ==========================================
// 10. RÉCUPÉRER LES REVENUS ET STATISTIQUES
// ==========================================

async function getDriverStatistics(driverId) {
  const idConducteur = Number(driverId);

  if (!Number.isSafeInteger(idConducteur) || idConducteur <= 0) {
    throw businessError("Identifiant conducteur invalide");
  }

  const exists = await rideRepository.driverExists(idConducteur);

  if (!exists) {
    throw businessError("Conducteur introuvable", 404);
  }

  return await rideRepository.getDriverStatistics(idConducteur);
}

// ==========================================
// 11. ACCEPTER UNE COURSE
// ==========================================

async function acceptRide(rideId, driverId) {
  const idCourse = Number(rideId);
  const idConducteur = Number(driverId);

  if (!Number.isSafeInteger(idCourse) || idCourse <= 0) {
    throw businessError("Identifiant de course invalide");
  }

  if (!Number.isSafeInteger(idConducteur) || idConducteur <= 0) {
    throw businessError("Identifiant conducteur invalide");
  }

  const exists = await rideRepository.driverExists(idConducteur);

  if (!exists) {
    throw businessError("Conducteur introuvable", 404);
  }

  let accepted;
  try {
    accepted = await rideRepository.acceptRide(idCourse, idConducteur);
  } catch (error) {
    if (error.code === "NO_APPROVED_MOTO") {
      throw businessError(
        "Vous devez disposer d'une moto validée par l'administration pour accepter une course.",
        403
      );
    }
    if (error.code === "ACTIVE_RIDE_EXISTS") {
      throw businessError(
        "Terminez ou refusez votre course en cours avant d'en accepter une autre.",
        409
      );
    }
    throw error;
  }

  if (!accepted) {
    throw businessError(
      "Cette course n'est plus disponible ou a déjà été acceptée",
      409
    );
  }

  // Récupérer les détails complets de la course avec le conducteur et la moto
  const rideDetails = await rideRepository.getRideDetailsForDriver(idCourse, idConducteur);

  if (!rideDetails) {
    throw businessError(
      "Impossible de récupérer les détails de la course après acceptation",
      500
    );
  }

  // Restructurer la réponse pour Phase 2 : données de course, conducteur, moto, client
  const result = {
    id_course: rideDetails.id_course,
    id_conducteur: rideDetails.id_conducteur,
    id_moto: rideDetails.id_moto,
    statut: rideDetails.statut,
    distance_km: rideDetails.distance_km,
    duree_estimee_min: rideDetails.duree_estimee_min,
    tarif_estime: rideDetails.tarif_estime,
    adresse_depart: rideDetails.adresse_depart,
    latitude_depart: rideDetails.latitude_depart,
    longitude_depart: rideDetails.longitude_depart,
    adresse_destination: rideDetails.adresse_destination,
    latitude_destination: rideDetails.latitude_destination,
    longitude_destination: rideDetails.longitude_destination,
    client: {
      nom: rideDetails.client_nom,
      prenom: rideDetails.client_prenom,
      telephone: rideDetails.client_telephone
    },
    moto: rideDetails.id_moto ? {
      id_moto: rideDetails.id_moto,
      marque: rideDetails.moto_marque,
      modele: rideDetails.moto_modele,
      immatriculation: rideDetails.moto_immatriculation,
      couleur: rideDetails.moto_couleur
    } : null,
    date_demande: rideDetails.date_demande,
    suivi: withProgress(rideDetails)
  };

  return result;
}

// ==========================================
// 12. REFUSER UNE COURSE PAR LE CONDUCTEUR
// ==========================================

async function refuseRide(rideId, driverId) {
  const idCourse = Number(rideId);
  const idConducteur = Number(driverId);

  if (!Number.isSafeInteger(idCourse) || idCourse <= 0) {
    throw businessError("Identifiant de course invalide");
  }

  if (!Number.isSafeInteger(idConducteur) || idConducteur <= 0) {
    throw businessError("Identifiant conducteur invalide");
  }

  const exists = await rideRepository.driverExists(idConducteur);

  if (!exists) {
    throw businessError("Conducteur introuvable", 404);
  }

  const refused = await rideRepository.refuseRide(
    idCourse,
    idConducteur
  );

  if (!refused) {
    throw businessError(
      "Impossible de refuser cette course : elle doit être acceptée par ce conducteur.",
      409
    );
  }

  return {
    id_course: idCourse,
    id_conducteur: null,
    statut: "DEMANDEE"
  };
}

// ==========================================
// 13. DÉMARRER UNE COURSE
// ==========================================

async function startRide(rideId, driverId) {
  const idCourse = Number(rideId);
  const idConducteur = Number(driverId);

  if (!Number.isSafeInteger(idCourse) || idCourse <= 0) {
    throw businessError("Identifiant de course invalide");
  }

  if (!Number.isSafeInteger(idConducteur) || idConducteur <= 0) {
    throw businessError("Identifiant conducteur invalide");
  }

  const exists = await rideRepository.driverExists(idConducteur);

  if (!exists) {
    throw businessError("Conducteur introuvable", 404);
  }

  const started = await rideRepository.startRide(
    idCourse,
    idConducteur
  );

  if (!started) {
    throw businessError(
      "Impossible de démarrer cette course : elle doit être acceptée par ce conducteur.",
      409
    );
  }

  return {
    id_course: idCourse,
    id_conducteur: idConducteur,
    statut: "EN_COURS"
  };
}

// ==========================================
// 14. TERMINER UNE COURSE
// ==========================================

async function finishRide(rideId, driverId) {
  const idCourse = Number(rideId);
  const idConducteur = Number(driverId);

  if (!Number.isSafeInteger(idCourse) || idCourse <= 0) {
    throw businessError("Identifiant de course invalide");
  }

  if (!Number.isSafeInteger(idConducteur) || idConducteur <= 0) {
    throw businessError("Identifiant conducteur invalide");
  }

  const exists = await rideRepository.driverExists(idConducteur);

  if (!exists) {
    throw businessError("Conducteur introuvable", 404);
  }

  const finished = await rideRepository.finishRide(
    idCourse,
    idConducteur
  );

  if (!finished) {
    throw businessError(
      "Impossible de terminer cette course : elle doit être en cours et appartenir à ce conducteur.",
      409
    );
  }

  return {
    id_course: idCourse,
    id_conducteur: idConducteur,
    statut: "TERMINEE"
  };
}

// ==========================================
// 15. ANNULER UNE COURSE PAR LE CLIENT
// ==========================================

async function cancelRide(rideId, clientId) {
  const idCourse = Number(rideId);
  const idClient = Number(clientId);

  if (!Number.isSafeInteger(idCourse) || idCourse <= 0) {
    throw businessError("Identifiant de course invalide");
  }

  if (!Number.isSafeInteger(idClient) || idClient <= 0) {
    throw businessError("Identifiant client invalide");
  }

  const exists = await rideRepository.clientExists(idClient);

  if (!exists) {
    throw businessError("Client introuvable", 404);
  }

  const cancelled = await rideRepository.cancelRide(
    idCourse,
    idClient
  );

  if (!cancelled) {
    throw businessError(
      "Cette course est introuvable, ne vous appartient pas ou ne peut plus être annulée.",
      409
    );
  }

  return {
    id_course: idCourse,
    id_client: idClient,
    statut: "ANNULEE"
  };
}

// ==========================================
// 16. ÉVALUER UN CONDUCTEUR
// ==========================================

async function createEvaluation(rideId, clientId, data) {
  const idCourse = Number(rideId);
  const idClient = Number(clientId);
  const note = Number(data?.note);

  if (!Number.isSafeInteger(idCourse) || idCourse <= 0) {
    throw businessError("Identifiant de course invalide");
  }

  if (!Number.isSafeInteger(idClient) || idClient <= 0) {
    throw businessError("Identifiant client invalide");
  }

  if (!Number.isInteger(note) || note < 1 || note > 5) {
    throw businessError("La note doit être comprise entre 1 et 5");
  }

  let commentaire = data?.commentaire ?? null;

  if (commentaire !== null) {
    if (typeof commentaire !== "string") {
      throw businessError("Commentaire invalide");
    }

    commentaire = commentaire.trim();

    if (commentaire.length > 2000) {
      throw businessError("Le commentaire ne doit pas dépasser 2000 caractères");
    }

    if (commentaire.length === 0) {
      commentaire = null;
    }
  }

  const ride = await rideRepository.findRideForEvaluation(
    idCourse,
    idClient
  );

  if (!ride) {
    throw businessError(
      "Course introuvable ou vous n'êtes pas autorisé à l'évaluer",
      404
    );
  }

  if (ride.statut !== "TERMINEE") {
    throw businessError(
      "Vous pouvez évaluer uniquement une course terminée",
      409
    );
  }

  if (!ride.id_conducteur) {
    throw businessError(
      "Aucun conducteur n'est associé à cette course",
      409
    );
  }

  const alreadyEvaluated =
    await rideRepository.evaluationExists(idCourse);

  if (alreadyEvaluated) {
    throw businessError("Cette course a déjà été évaluée", 409);
  }

  try {
    return await rideRepository.createEvaluation({
      note,
      commentaire,
      id_conducteur: ride.id_conducteur,
      id_course: idCourse,
      id_client: idClient
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      throw businessError("Cette course a déjà été évaluée", 409);
    }

    throw error;
  }
}

// ==========================================
// 17. EXPORTER LES FONCTIONS
// ==========================================

module.exports = {
  createRide,
  estimateRide,
  updateDriverPosition,
  getRideHistory,
  getRideDetails,
  getAvailableRides,
  getDriverRides,
  getDriverRideHistory,
  getDriverEvaluations,
  getDriverStatistics,
  acceptRide,
  refuseRide,
  startRide,
  finishRide,
  cancelRide,
  createEvaluation
};
