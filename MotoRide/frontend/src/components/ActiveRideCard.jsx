import { formatDistance, formatEuro, formatMinutes } from "../services/rideFormat";
import RideStatusBadge from "./RideStatusBadge";
import "./ActiveRideCard.css";

export default function ActiveRideCard({ 
  ride, 
  onStart, 
  onEnd, 
  isProcessing = false,
  driverPosition = null 
}) {
  if (!ride) {
    return null;
  }

  const isStarted = ride.statut === 'EN_COURS';
  const canStart = ride.statut === 'ACCEPTEE' && !isStarted;
  const canEnd = isStarted;
  
  const clientName = `${ride.client_prenom || ''} ${ride.client_nom || ''}`.trim();
  const clientPhone = ride.client_telephone || 'N/A';
  const distance = formatDistance(ride.distance_km);
  const duration = formatMinutes(ride.duree_estimee_min);
  const price = formatEuro(ride.tarif_estime);

  return (
    <div className={`active-ride-card status-${ride.statut.toLowerCase()}`}>
      {/* HEADER */}
      <div className="card-header">
        <div className="client-info">
          <div className="client-name">{clientName}</div>
          <div className="client-contact">Téléphone : {clientPhone}</div>
        </div>
        <div className="ride-badge">
          <span className="badge-text">Course #{ride.id_course}</span>
        </div>
      </div>

      {/* STATUS */}
      <div className="status-section">
        <RideStatusBadge status={ride.statut} />
      </div>

      {/* ROUTE SECTION */}
      <div className="card-route-section">
        <div className="route-item">
          <div className="route-marker">📍</div>
          <div className="route-details">
            <div className="route-label">Départ</div>
            <div className="route-address" title={ride.adresse_depart}>
              {ride.adresse_depart}
            </div>
          </div>
        </div>

        <div className="route-line-wrapper">
          <div className="route-line"></div>
        </div>

        <div className="route-item">
          <div className="route-marker">🎯</div>
          <div className="route-details">
            <div className="route-label">Destination</div>
            <div className="route-address" title={ride.adresse_destination}>
              {ride.adresse_destination}
            </div>
          </div>
        </div>
      </div>

      {/* METRICS */}
      <div className="card-metrics">
        <div className="metric-item">
          <div className="metric-icon">📏</div>
          <div className="metric-content">
            <span className="metric-label">Distance</span>
            <span className="metric-value">{distance}</span>
          </div>
        </div>

        <div className="metric-divider"></div>

        <div className="metric-item">
          <div className="metric-icon">⏱️</div>
          <div className="metric-content">
            <span className="metric-label">Durée</span>
            <span className="metric-value">{duration}</span>
          </div>
        </div>

        <div className="metric-divider"></div>

        <div className="metric-item">
          <div className="metric-icon">💰</div>
          <div className="metric-content">
            <span className="metric-label">Tarif</span>
            <span className="metric-value-highlighted">{price}</span>
          </div>
        </div>
      </div>

      {/* ACTION BUTTONS */}
      <div className="card-footer">
        <button
          className={`btn-action btn-start ${isProcessing && canStart ? 'loading' : ''}`}
          onClick={() => onStart(ride.id_course)}
          disabled={!canStart || isProcessing}
        >
          {isProcessing && canStart ? 'Démarrage...' : 'Démarrer'}
        </button>
        
        <button
          className={`btn-action btn-end ${isProcessing && canEnd ? 'loading' : ''}`}
          onClick={() => onEnd(ride.id_course)}
          disabled={!canEnd || isProcessing}
        >
          {isProcessing && canEnd ? 'Terminaison...' : 'Terminer'}
        </button>
      </div>

      {/* DRIVER POSITION (if EN_COURS) */}
      {isStarted && driverPosition && (
        <div className="card-position">
          <div className="position-header">
            <span className="position-icon">📍</span>
            <span className="position-title">Votre position</span>
          </div>
          <div className="position-coords">
            {driverPosition.latitude.toFixed(4)}, {driverPosition.longitude.toFixed(4)}
          </div>
        </div>
      )}
    </div>
  );
}
