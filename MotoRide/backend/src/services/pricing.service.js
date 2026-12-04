// Calcul serveur de la distance, de la durée et du tarif d'une course.

const OSRM_URL =
  process.env.OSRM_BASE_URL || "https://router.project-osrm.org";
const OSRM_TIMEOUT_MS = 5000;

// Vitesse moyenne et coefficient de détour utilisés si OSRM est indisponible.
const FALLBACK_SPEED_KMH = 25;
const FALLBACK_DETOUR_FACTOR = 1.3;

function envNumber(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

function getTariff() {
  return {
    base: envNumber("TARIF_BASE_EUR", 2.5),
    parKm: envNumber("TARIF_PAR_KM_EUR", 0.9),
    parMinute: envNumber("TARIF_PAR_MIN_EUR", 0.15),
    minimum: envNumber("TARIF_MINIMUM_EUR", 5)
  };
}

function round(value, decimals) {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

// Distance à vol d'oiseau en kilomètres (formule de haversine).
function haversineKm(a, b) {
  const earthRadiusKm = 6371;
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.latitude)) *
      Math.cos(toRadians(b.latitude)) *
      Math.sin(dLon / 2) ** 2;

  return 2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(h)));
}

function calculateFare(distanceKm, durationMin) {
  const tariff = getTariff();
  const raw =
    tariff.base + distanceKm * tariff.parKm + durationMin * tariff.parMinute;

  return round(Math.max(raw, tariff.minimum), 2);
}

async function fetchOsrmRoute(depart, destination, fetchImpl) {
  const url =
    `${OSRM_URL}/route/v1/driving/` +
    `${depart.longitude},${depart.latitude};` +
    `${destination.longitude},${destination.latitude}?overview=false`;

  const response = await fetchImpl(url, {
    signal: AbortSignal.timeout(OSRM_TIMEOUT_MS)
  });

  if (!response.ok) {
    throw new Error(`OSRM HTTP ${response.status}`);
  }

  const data = await response.json();
  const route = data?.routes?.[0];

  if (
    data?.code !== "Ok" ||
    !route ||
    !Number.isFinite(route.distance) ||
    !Number.isFinite(route.duration)
  ) {
    throw new Error("Réponse OSRM invalide");
  }

  return {
    distanceKm: route.distance / 1000,
    durationMin: route.duration / 60
  };
}

async function estimateTrip(depart, destination, fetchImpl = fetch) {
  let distanceKm;
  let durationMin;
  let source = "OSRM";

  try {
    ({ distanceKm, durationMin } = await fetchOsrmRoute(
      depart,
      destination,
      fetchImpl
    ));
  } catch {
    source = "ESTIMATION";
    distanceKm = haversineKm(depart, destination) * FALLBACK_DETOUR_FACTOR;
    durationMin = (distanceKm / FALLBACK_SPEED_KMH) * 60;
  }

  const distance_km = Math.max(round(distanceKm, 2), 0.01);
  const duree_estimee_min = Math.max(Math.ceil(durationMin), 1);

  return {
    distance_km,
    duree_estimee_min,
    tarif_estime: calculateFare(distance_km, duree_estimee_min),
    devise: "EUR",
    source
  };
}

// Progression calculée à partir de la position du conducteur.
function computeProgress(ride) {
  const total = Number(ride.distance_km);
  const eta = Number(ride.duree_estimee_min);
  const latitude = Number(ride.latitude_conducteur);
  const longitude = Number(ride.longitude_conducteur);

  if (ride.statut === "TERMINEE") {
    return {
      progression_pct: 100,
      distance_restante_km: 0,
      temps_restant_min: 0
    };
  }

  if (
    ride.statut !== "EN_COURS" ||
    !Number.isFinite(total) ||
    total <= 0 ||
    ride.latitude_conducteur === null ||
    ride.latitude_conducteur === undefined ||
    ride.longitude_conducteur === null ||
    ride.longitude_conducteur === undefined ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return null;
  }

  const destination = {
    latitude: Number(ride.latitude_destination),
    longitude: Number(ride.longitude_destination)
  };
  const depart = {
    latitude: Number(ride.latitude_depart),
    longitude: Number(ride.longitude_depart)
  };
  const driver = { latitude, longitude };

  const straightTotal = haversineKm(depart, destination);
  const straightLeft = haversineKm(driver, destination);
  // Rapport route / vol d'oiseau pour convertir la distance restante.
  const ratio = straightTotal > 0 ? total / straightTotal : 1;

  const remaining = Math.min(total, straightLeft * ratio);
  const share = remaining / total;

  return {
    progression_pct: Math.min(100, Math.max(0, Math.round((1 - share) * 100))),
    distance_restante_km: round(remaining, 2),
    temps_restant_min: Number.isFinite(eta)
      ? Math.max(0, Math.ceil(eta * share))
      : null
  };
}

module.exports = {
  calculateFare,
  computeProgress,
  estimateTrip,
  haversineKm
};
