const assert = require("node:assert/strict");
const test = require("node:test");

const pricing = require("../src/services/pricing.service");

const depart = { latitude: 48.8566, longitude: 2.3522 };
const destination = { latitude: 48.8584, longitude: 2.2945 };

test("fare combines base, distance and duration with a minimum", () => {
  assert.equal(pricing.calculateFare(10, 20), 14.5);
  assert.equal(pricing.calculateFare(0.1, 1), 5);
});

test("estimateTrip uses the route returned by OSRM", async () => {
  const estimate = await pricing.estimateTrip(depart, destination, async () => ({
    ok: true,
    json: async () => ({
      code: "Ok",
      routes: [{ distance: 5234, duration: 610 }]
    })
  }));

  assert.deepEqual(estimate, {
    distance_km: 5.23,
    duree_estimee_min: 11,
    tarif_estime: 8.86,
    devise: "EUR",
    source: "OSRM"
  });
});

test("estimateTrip falls back to a local estimate when OSRM fails", async () => {
  const estimate = await pricing.estimateTrip(depart, destination, async () => {
    throw new Error("réseau indisponible");
  });

  assert.equal(estimate.source, "ESTIMATION");
  assert.ok(estimate.distance_km > 4 && estimate.distance_km < 6);
  assert.ok(estimate.tarif_estime >= 5);
});

test("progress is derived from the driver position", () => {
  const ride = {
    statut: "EN_COURS",
    distance_km: 10,
    duree_estimee_min: 20,
    latitude_depart: 48.0,
    longitude_depart: 2.0,
    latitude_destination: 48.1,
    longitude_destination: 2.0,
    latitude_conducteur: 48.05,
    longitude_conducteur: 2.0
  };

  const progress = pricing.computeProgress(ride);

  assert.ok(progress.progression_pct >= 45 && progress.progression_pct <= 55);
  assert.ok(progress.distance_restante_km > 4 && progress.distance_restante_km < 6);
  assert.ok(progress.temps_restant_min >= 9 && progress.temps_restant_min <= 11);
  assert.equal(pricing.computeProgress({ ...ride, latitude_conducteur: null }), null);
  assert.equal(pricing.computeProgress({ ...ride, statut: "TERMINEE" }).progression_pct, 100);
});
