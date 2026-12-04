import { formatDateTime, formatDistance, formatEuro, formatMinutes } from "../services/rideFormat";
import "./RideDetailsPanel.css";
import RideStatusBadge from "./RideStatusBadge";

export default function RideDetailsPanel({ ride, showDriver = false, showMap = false, children }) {
  if (!ride) {
    return <div className="ride-details-empty">Aucune course disponible</div>;
  }

  const rideStatus = ride.statut || "DEMANDEE";
  return (
    <div className="ride-details-panel">
      {/* HEADER - STATUT */}
      <div className={`ride-details-header status-${rideStatus.toLowerCase()}`}>
        <div className="ride-status">
          <RideStatusBadge status={rideStatus} />
          <span className="ride-id">Course #{ride.id_course}</span>
        </div>
        <div className="ride-date">
          {ride.date_demande && formatDateTime(ride.date_demande)}
        </div>
      </div>

      {/* CONTENU PRINCIPAL */}
      <div className="ride-details-content">
        {/* TRAJET */}
        <section className="ride-section route-section">
          <h3 className="section-title">Trajet</h3>
          <div className="route-details">
            <div className="location departure">
              <div className="location-label">Départ</div>
              <div className="location-address">{ride.adresse_depart}</div>
              {ride.latitude_depart && ride.longitude_depart && (
                <div className="location-gps">
                  {Number(ride.latitude_depart).toFixed(4)}, {Number(ride.longitude_depart).toFixed(4)}
                </div>
              )}
            </div>

            <div className="route-arrow">↓</div>

            <div className="location destination">
              <div className="location-label">Destination</div>
              <div className="location-address">{ride.adresse_destination}</div>
              {ride.latitude_destination && ride.longitude_destination && (
                <div className="location-gps">
                  {Number(ride.latitude_destination).toFixed(4)}, {Number(ride.longitude_destination).toFixed(4)}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* MÉTRIQUES DU TRAJET */}
        <section className="ride-section metrics-section">
          <h3 className="section-title">Détails du trajet</h3>
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">Distance</div>
              <div className="metric-value">{formatDistance(ride.distance_km)}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Durée estimée</div>
              <div className="metric-value">{formatMinutes(ride.duree_estimee_min)}</div>
            </div>
            {ride.duree_reelle_min && (
              <div className="metric-card completed">
                <div className="metric-label">Durée réelle</div>
                <div className="metric-value">{formatMinutes(ride.duree_reelle_min)}</div>
              </div>
            )}
          </div>
        </section>

        {/* TARIFS */}
        <section className="ride-section pricing-section">
          <h3 className="section-title">Tarif</h3>
          <div className="pricing-details">
            <div className="price-row">
              <span className="price-label">Tarif estimé</span>
              <span className="price-value estimated">{formatEuro(ride.tarif_estime)}</span>
            </div>
            {ride.tarif_final && (
              <div className="price-row completed">
                <span className="price-label">Tarif final</span>
                <span className="price-value final">{formatEuro(ride.tarif_final)}</span>
              </div>
            )}
          </div>
        </section>

        {/* HORAIRES */}
        <section className="ride-section timing-section">
          <h3 className="section-title">Horaires</h3>
          <div className="timing-details">
            <div className="timing-row">
              <span className="timing-label">Demande</span>
              <span className="timing-value">{ride.date_demande ? formatDateTime(ride.date_demande) : "N/A"}</span>
            </div>
            {ride.date_debut && (
              <div className="timing-row">
                <span className="timing-label">Début</span>
                <span className="timing-value">{formatDateTime(ride.date_debut)}</span>
              </div>
            )}
            {ride.date_fin && (
              <div className="timing-row">
                <span className="timing-label">Fin</span>
                <span className="timing-value">{formatDateTime(ride.date_fin)}</span>
              </div>
            )}
          </div>
        </section>

        {/* CLIENT (pour le conducteur) */}
        {showDriver && ride.client_nom && (
          <section className="ride-section client-section">
            <h3 className="section-title">Informations du client</h3>
            <div className="client-info">
              <div className="client-basic">
                <div className="client-name">
                  {ride.client_prenom} {ride.client_nom}
                </div>
                {ride.client_telephone && (
                  <div className="client-contact">
                    📞 {ride.client_telephone}
                  </div>
                )}
                {ride.client_email && (
                  <div className="client-contact">
                    ✉️ {ride.client_email}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* CONDUCTEUR (pour le client après acceptation) */}
        {showDriver && rideStatus !== "DEMANDEE" && ride.driver_nom && (
          <section className="ride-section driver-section">
            <h3 className="section-title">Conducteur accepté</h3>
            <div className="driver-info">
              <div className="driver-basic">
                <div className="driver-name">
                  {ride.driver_prenom} {ride.driver_nom}
                </div>
                {ride.driver_phone && (
                  <div className="driver-contact">
                    📞 {ride.driver_phone}
                  </div>
                )}
                {ride.driver_rating && (
                  <div className="driver-rating">
                    ⭐ {ride.driver_rating}/5.0
                  </div>
                )}
              </div>

              {/* VÉHICULE */}
              {ride.moto && (
                <div className="vehicle-info">
                  <div className="vehicle-detail">
                    <span className="label">Véhicule:</span>
                    <span className="value">
                      {ride.moto.marque} {ride.moto.modele}
                    </span>
                  </div>
                  <div className="vehicle-detail">
                    <span className="label">Immatriculation:</span>
                    <span className="value">{ride.moto.immatriculation}</span>
                  </div>
                  {ride.moto.couleur && (
                    <div className="vehicle-detail">
                      <span className="label">Couleur:</span>
                      <span className="value">{ride.moto.couleur}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {/* MAP */}
        {showMap && children}
      </div>
    </div>
  );
}
