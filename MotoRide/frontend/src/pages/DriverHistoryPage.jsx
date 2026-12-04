
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/useAuth";
import { API_BASE_URL } from "../services/api";
import { formatDistance, formatEuro, formatMinutes } from "../services/rideFormat";
import RideStatusBadge from "../components/RideStatusBadge";
import { RIDE_STATUSES, normalizeRideStatus } from "../services/rideStatus";

function DriverHistoryPage() {
  const { token } = useAuth();

  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState(
    token ? "" : "Vous devez être connecté."
  );
  const [statusFilter, setStatusFilter] = useState("TOUTES");

  useEffect(() => {
    async function loadHistory() {
      try {
        const response = await fetch(
          `${API_BASE_URL}/rides/driver-history`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json"
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Impossible de récupérer votre historique."
          );
        }

        setError("");
        setRides(data.rides || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    if (token) {
      loadHistory();
    }
  }, [token]);

  const formatDate = (date) => {
    if (!date) {
      return "Non renseignée";
    }

    return new Date(date).toLocaleString("fr-FR", {
      dateStyle: "short",
      timeStyle: "short"
    });
  };

  const filteredRides = rides.filter((ride) =>
    statusFilter === "TOUTES"
      ? true
      : normalizeRideStatus(ride.statut) === statusFilter
  );

  return (
    <main className="driver-history-page">
      <h1>Mon historique de courses</h1>

      <p>
        Retrouvez toutes les courses terminées et annulées qui vous ont été
        attribuées.
      </p>

      <p>
        <Link to="/driver">← Retour au tableau de bord</Link>
      </p>

      <hr />

      {loading && <p>Chargement de votre historique...</p>}

      {error && (
        <p className="feedback-message feedback-message--error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && rides.length === 0 && (
        <p>Vous n'avez pas encore d'historique de courses.</p>
      )}

      {!loading && !error && rides.length > 0 && (
        <>
          <div className="ride-history-filters" aria-label="Filtrer les courses">
            <button
              type="button"
              className={statusFilter === "TOUTES" ? "is-active" : ""}
              aria-pressed={statusFilter === "TOUTES"}
              onClick={() => setStatusFilter("TOUTES")}
            >
              Toutes
            </button>
            {RIDE_STATUSES.map((status) => (
              <button
                type="button"
                key={status.key}
                className={statusFilter === status.key ? "is-active" : ""}
                aria-pressed={statusFilter === status.key}
                onClick={() => setStatusFilter(status.key)}
              >
                {status.label}
              </button>
            ))}
          </div>

          <h2>{filteredRides.length} course(s) dans votre historique</h2>

          {filteredRides.map((ride) => (
            <article
              key={ride.id_course}
              className="driver-history-card"
            >
              <h3>Course n° {ride.id_course}</h3>

              <p>
                <strong>Statut :</strong>{" "}
                <RideStatusBadge status={ride.statut} />
              </p>

              <hr />

              <h3>Informations de la course</h3>

              <p>
                <strong>Départ :</strong>{" "}
                {ride.adresse_depart || "Non renseigné"}
              </p>

              <p>
                <strong>Destination :</strong>{" "}
                {ride.adresse_destination || "Non renseignée"}
              </p>

              <p>
                <strong>Distance :</strong>{" "}
                {formatDistance(ride.distance_km)}
              </p>

              <p>
                <strong>Durée estimée :</strong>{" "}
                {formatMinutes(ride.duree_estimee_min)}
              </p>

              <p>
                <strong>Tarif estimé :</strong>{" "}
                {formatEuro(ride.tarif_estime)}
              </p>

              {ride.tarif_final !== null && (
                <p>
                  <strong>Tarif final :</strong> {formatEuro(ride.tarif_final)}
                </p>
              )}

              <hr />

              <h3>Informations du client</h3>

              <p>
                <strong>Nom :</strong>{" "}
                {ride.client_nom || "Non renseigné"}
              </p>

              <p>
                <strong>Prénom :</strong>{" "}
                {ride.client_prenom || "Non renseigné"}
              </p>

              <p>
                <strong>Téléphone :</strong>{" "}
                {ride.client_telephone || "Non renseigné"}
              </p>

              <hr />

              <h3>Dates</h3>

              <p>
                <strong>Date de demande :</strong>{" "}
                {formatDate(ride.date_demande)}
              </p>

              <p>
                <strong>Date de début :</strong>{" "}
                {formatDate(ride.date_debut)}
              </p>

              <p>
                <strong>Date de fin :</strong>{" "}
                {formatDate(ride.date_fin)}
              </p>
            </article>
          ))}
        </>
      )}
    </main>
  );
}

export default DriverHistoryPage;
