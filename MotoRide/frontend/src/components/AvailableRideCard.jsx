import { formatDistance } from "../services/rideFormat";
import "./AvailableRideCard.css";

export default function AvailableRideCard({
  ride,
  onAccept,
  isProcessing = false,
}) {
  if (!ride) {
    return (
      <div className="available-ride-card">
        <p>Données de course manquantes</p>
      </div>
    );
  }

  const distanceKm = formatDistance(ride.distance_km);
  const duration = ride.duree_estimee_min || 0;
  const estimatedPrice = Number(ride.tarif_estime) || 0;
  const clientName = `${ride.client_prenom || ''} ${ride.client_nom || ''}`.trim() || "Client";
  const clientPhone = ride.client_telephone || "N/A";
  const departureAddress = ride.adresse_depart || "N/A";
  const destinationAddress = ride.adresse_destination || "N/A";
  const requestTime = ride.date_demande
    ? new Date(ride.date_demande).toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "N/A";

  const handleAccept = async () => {
    if (onAccept && typeof onAccept === "function") {
      await onAccept(ride.id_course);
    }
  };

  return (
    <div className={`available-ride-card ${isProcessing ? "accepting" : ""}`}>
      {/* HEADER */}
      <div className="card-header">
        <div className="client-info">
          <div className="client-name">{clientName}</div>
          <div className="client-contact">Téléphone : {clientPhone}</div>
        </div>
        <div className="time-badge">Demandée à {requestTime}</div>
      </div>

      {/* ROUTE */}
      <div className="card-route-section">
        <div className="route-item">
          <div className="route-marker" aria-hidden="true">1</div>
          <div className="route-details">
            <div className="route-label">Départ</div>
            <div className="route-address">{departureAddress}</div>
          </div>
        </div>

        <div className="route-line-wrapper">
          <div className="route-line"></div>
        </div>

        <div className="route-item">
          <div className="route-marker" aria-hidden="true">2</div>
          <div className="route-details">
            <div className="route-label">Destination</div>
            <div className="route-address">{destinationAddress}</div>
          </div>
        </div>
      </div>

      {/* METRICS */}
      <div className="card-metrics">
        <div className="metric-item">
          <div className="metric-icon" aria-hidden="true"></div>
          <div className="metric-content">
            <div className="metric-label">Distance</div>
            <div className="metric-value">{distanceKm} km</div>
          </div>
        </div>

        <div className="metric-divider"></div>

        <div className="metric-item">
          <div className="metric-icon" aria-hidden="true"></div>
          <div className="metric-content">
            <div className="metric-label">Durée</div>
            <div className="metric-value">{duration} min</div>
          </div>
        </div>

        <div className="metric-divider"></div>

        <div className="metric-item">
          <div className="metric-icon" aria-hidden="true"></div>
          <div className="metric-content">
            <div className="metric-label">Tarif</div>
            <div className="metric-value-highlighted">
              {estimatedPrice.toFixed(2)}€
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div className="card-footer">
        <button
          className="btn-accept-ride"
          onClick={handleAccept}
          disabled={isProcessing}
        >
          {isProcessing ? "Acceptation..." : "Accepter la course"}
        </button>
      </div>

      {/* GPS DATA (hidden) */}
      <div className="card-gps-data">
        {ride.latitude_depart && ride.longitude_depart && (
          <span>
            Départ: {ride.latitude_depart}, {ride.longitude_depart}
          </span>
        )}
        {ride.latitude_destination && ride.longitude_destination && (
          <span>
            Dest: {ride.latitude_destination}, {ride.longitude_destination}
          </span>
        )}
      </div>
    </div>
  );
}
