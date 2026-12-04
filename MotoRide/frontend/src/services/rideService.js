
import { apiRequest } from "./api";

// ==========================================
// SERVICE FRONTEND : GESTION DES COURSES
// ==========================================

// 1. CRÉER UNE NOUVELLE COURSE (CLIENT)

export async function createRide(rideData, token) {
  return apiRequest(
    "/rides",
    {
      method: "POST",
      body: JSON.stringify(rideData)
    },
    token
  );
}

// 1 bis. ESTIMER UN TRAJET (CLIENT) : distance, durée et tarif calculés par l'API

export async function estimateRide(rideData, token, options = {}) {
  return apiRequest(
    "/rides/estimate",
    {
      method: "POST",
      body: JSON.stringify(rideData),
      signal: options.signal
    },
    token
  );
}

// 1 ter. ENVOYER LA POSITION DU CONDUCTEUR PENDANT LA COURSE

export async function updateDriverPosition(rideId, position, token) {
  return apiRequest(
    `/rides/${rideId}/position`,
    {
      method: "POST",
      body: JSON.stringify(position)
    },
    token
  );
}

// 2. RÉCUPÉRER L'HISTORIQUE DES COURSES (CLIENT)

export async function getRideHistory(token) {
  return apiRequest(
    "/rides/history",
    {
      method: "GET"
    },
    token
  );
}

// 3. RÉCUPÉRER LES DÉTAILS D'UNE COURSE

export async function getRideDetails(rideId, token) {
  return apiRequest(
    `/rides/${rideId}`,
    {
      method: "GET"
    },
    token
  );
}

// 4. ANNULER UNE COURSE (CLIENT)

export async function cancelRide(rideId, token) {
  return apiRequest(
    `/rides/${rideId}/cancel`,
    {
      method: "DELETE"
    },
    token
  );
}

// 5. RÉCUPÉRER LES COURSES DISPONIBLES (CONDUCTEUR)

export async function getAvailableRides(token) {
  return apiRequest(
    "/rides/available",
    {
      method: "GET"
    },
    token
  );
}

// 6. RÉCUPÉRER MES COURSES (CONDUCTEUR)

export async function getDriverRides(token) {
  return apiRequest(
    "/rides/my-rides",
    {
      method: "GET"
    },
    token
  );
}

// 7. RÉCUPÉRER L'HISTORIQUE DU CONDUCTEUR

export async function getDriverRideHistory(token) {
  return apiRequest(
    "/rides/driver-history",
    {
      method: "GET"
    },
    token
  );
}

// 8. RÉCUPÉRER LES ÉVALUATIONS DU CONDUCTEUR

export async function getDriverEvaluations(token) {
  return apiRequest(
    "/rides/driver-evaluations",
    {
      method: "GET"
    },
    token
  );
}

// 9. RÉCUPÉRER LES REVENUS ET STATISTIQUES DU CONDUCTEUR

export async function getDriverStatistics(token) {
  return apiRequest(
    "/rides/driver-statistics",
    {
      method: "GET"
    },
    token
  );
}

// 10. ACCEPTER UNE COURSE (CONDUCTEUR)

export async function acceptRide(rideId, token) {
  return apiRequest(
    `/rides/${rideId}/accept`,
    {
      method: "POST"
    },
    token
  );
}

// 11. REFUSER UNE COURSE (CONDUCTEUR)

export async function refuseRide(rideId, token) {
  return apiRequest(
    `/rides/${rideId}/refuse`,
    {
      method: "POST"
    },
    token
  );
}

// 12. DÉMARRER UNE COURSE (CONDUCTEUR)

export async function startRide(rideId, token) {
  return apiRequest(
    `/rides/${rideId}/start`,
    {
      method: "POST"
    },
    token
  );
}

// 13. TERMINER UNE COURSE (CONDUCTEUR)

export async function finishRide(rideId, token) {
  return apiRequest(
    `/rides/${rideId}/finish`,
    {
      method: "POST"
    },
    token
  );
}

// ==========================================
// SERVICE FRONTEND : GESTION DES MOTOS
// ==========================================

// 14. ENVOYER LES DOCUMENTS DE LA MOTO

export async function submitMotoDocuments(
  carteGrise,
  permis,
  assurance,
  token
) {
  const formData = new FormData();

  formData.append("carte_grise", carteGrise);
  formData.append("permis", permis);
  formData.append("assurance", assurance);

  return apiRequest(
    "/motos/documents",
    {
      method: "POST",
      body: formData
    },
    token
  );
}

// 15. CONSULTER MES DEMANDES DE VALIDATION

export async function getMyMotoRequests(token) {
  return apiRequest(
    "/motos/my-requests",
    {
      method: "GET"
    },
    token
  );
}
