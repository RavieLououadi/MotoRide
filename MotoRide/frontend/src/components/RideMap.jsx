
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  useMap
} from "react-leaflet";

import { useEffect, useState } from "react";
import L from "leaflet";
import { canRequestRoute } from "../services/locationServices";

// Icônes des marqueurs
const markerIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

// Icône de la moto du conducteur
const driverIcon = L.divIcon({
  className: "driver-position-marker",
  html: "<span style=\"display:block;width:22px;height:22px;border-radius:50%;background:#1d6fe8;border:3px solid #fff;box-shadow:0 0 0 2px #1d6fe8\"></span>",
  iconSize: [22, 22],
  iconAnchor: [11, 11]
});

// Ajuster automatiquement la carte
function MapUpdater({ depart, destination, driverPosition }) {
  const map = useMap();

  const key = [depart, destination, driverPosition]
    .map((point) => (point ? `${point.latitude},${point.longitude}` : ""))
    .join("|");

  useEffect(() => {
    const points = key
      .split("|")
      .filter(Boolean)
      .map((pair) => pair.split(",").map(Number));

    if (points.length > 1) {
      map.fitBounds(L.latLngBounds(points), { padding: [50, 50] });
    } else if (points.length === 1) {
      map.setView(points[0], 14);
    }
  }, [key, map]);

  return null;
}

function RideMap({
  depart,
  destination,
  driverPosition = null,
  enabled = false,
  showSummary = true
}) {
  const centre = [48.8566, 2.3522];
  const canCalculateRoute = canRequestRoute(enabled, depart, destination);
  const routeKey = canCalculateRoute
    ? [depart.latitude, depart.longitude, destination.latitude, destination.longitude].join(",")
    : "";

  const [route, setRoute] = useState([]);
  const [distance, setDistance] = useState(null);
  const [duration, setDuration] = useState(null);
  const [routeError, setRouteError] = useState("");

  // Calculer le trajet avec OSRM (uniquement si les coordonnées changent)
  useEffect(() => {

    if (!routeKey) return;

    const [fromLat, fromLon, toLat, toLon] = routeKey.split(",").map(Number);
    const controller = new AbortController();

    async function calculateRoute() {
      try {
        setRoute([]);
        setDistance(null);
        setDuration(null);
        setRouteError("");

        // Vérifier que les coordonnées sont valides
        if (!Number.isFinite(fromLat) || !Number.isFinite(fromLon) || !Number.isFinite(toLat) || !Number.isFinite(toLon)) {
          throw new Error("Coordonnées invalides pour le calcul du trajet.");
        }

        const url =
          `https://router.project-osrm.org/route/v1/driving/` +
          `${fromLon},${fromLat};` +
          `${toLon},${toLat}` +
          `?overview=full&geometries=geojson`;

        console.log("Route URL:", url);

        const response = await fetch(url, {
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error("Erreur de calcul du trajet.");
        }

        const data = await response.json();

        if (data.code !== "Ok" || !data.routes.length) {
          throw new Error("Aucun itinéraire trouvé.");
        }

        const trajet = data.routes[0];

        // OSRM renvoie [longitude, latitude].
        // Leaflet attend [latitude, longitude].
        const coordinates = trajet.geometry.coordinates.map(
          ([longitude, latitude]) => [latitude, longitude]
        );

        setRoute(coordinates);

        // Conversion en kilomètres et minutes
        setDistance((trajet.distance / 1000).toFixed(2));
        setDuration(Math.ceil(trajet.duration / 60));

      } catch (err) {

        if (err.name !== "AbortError") {
          console.error("Erreur itinéraire :", err);
          setRouteError("Impossible de calculer le trajet.");
        }

      }
    }

    calculateRoute();

    return () => {
      controller.abort();
    };

  }, [routeKey]);

  if (!enabled) {
    return (
      <p className="location-services-map-placeholder" role="status">
        Autorisez les services externes pour afficher la carte et calculer l’itinéraire.
      </p>
    );
  }

  return (
    <div>

      <MapContainer
        center={centre}
        zoom={12}
        style={{ height: "400px", width: "100%" }}
      >

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {depart && (
          <Marker
            position={[depart.latitude, depart.longitude]}
            icon={markerIcon}
          />
        )}

        {destination && (
          <Marker
            position={[destination.latitude, destination.longitude]}
            icon={markerIcon}
          />
        )}

        {canCalculateRoute && route.length > 0 && (
          <Polyline
            positions={route}
            pathOptions={{
              color: "#f26a21",
              weight: 5
            }}
          />
        )}

        {driverPosition && (
          <Marker
            position={[driverPosition.latitude, driverPosition.longitude]}
            icon={driverIcon}
          />
        )}

        <MapUpdater
          depart={depart}
          destination={destination}
          driverPosition={driverPosition}
        />

      </MapContainer>

      {/* Informations sur le trajet */}
      {showSummary && canCalculateRoute && distance !== null && duration !== null && (
        <div>
          <p>Distance : {distance} km</p>
          <p>Durée estimée : {duration} minutes</p>
        </div>
      )}

      {canCalculateRoute && routeError && (
        <p role="alert" style={{ color: "red" }}>
          {routeError}
        </p>
      )}

    </div>
  );
}

export default RideMap;
