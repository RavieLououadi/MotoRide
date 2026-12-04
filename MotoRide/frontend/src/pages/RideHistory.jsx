
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/useAuth";
import {
  getRideHistory,
  cancelRide
} from "../services/rideService";
import RideStatusBadge from "../components/RideStatusBadge";
import { normalizeRideStatus, RIDE_STATUSES } from "../services/rideStatus";

function RideHistory() {
  const { token } = useAuth();

  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState(
    token ? "" : "Vous devez être connecté pour consulter votre historique."
  );
  const [message, setMessage] = useState("");
  const [cancellingId, setCancellingId] = useState(null);
  const [rideToCancel, setRideToCancel] = useState(null);
  const [statusFilter, setStatusFilter] = useState("TOUTES");

  useEffect(() => {
    async function loadHistory() {
      try {
        const result = await getRideHistory(token);
        setError("");
        setRides(result.rides || []);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    if (token) {
      loadHistory();
    }
  }, [token]);

  async function handleCancel(rideId) {
    try {
      setCancellingId(rideId);
      setError("");
      setMessage("");

      await cancelRide(rideId, token);

      setRides((previousRides) =>
        previousRides.map((ride) =>
          ride.id_course === rideId
            ? { ...ride, statut: "ANNULEE" }
            : ride
        )
      );

      setMessage("Course annulée avec succès.");
      setRideToCancel(null);
    } catch (error) {
      setError(error.message);
    } finally {
      setCancellingId(null);
    }
  }

  const filteredRides = rides.filter((ride) =>
    statusFilter === "TOUTES"
      ? true
      : normalizeRideStatus(ride.statut) === statusFilter
  );

  return (
    <main className="ride-history">
      <h1>Mon historique de courses</h1>

      <Link to="/client">
        Retour à mon espace client
      </Link>

      {loading && (
        <p>Chargement de votre historique...</p>
      )}

      {error && (
        <p role="alert">{error}</p>
      )}

      {message && (
        <p role="status">{message}</p>
      )}

      {!loading && rides.length > 0 && (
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
      )}

      {!loading && !error && rides.length === 0 && (
        <p>Vous n'avez pas encore effectué de course.</p>
      )}

      {!loading && filteredRides.length > 0 && (
        <section>
          {filteredRides.map((ride) => (
            <article key={ride.id_course}>
              <h2>Course n° {ride.id_course}</h2>

              <p>
                <strong>Départ :</strong>{" "}
                {ride.adresse_depart}
              </p>

              <p>
                <strong>Destination :</strong>{" "}
                {ride.adresse_destination}
              </p>

              <p>
                <strong>Statut :</strong>{" "}
                <RideStatusBadge status={ride.statut} />
              </p>

              <Link to={`/rides/${ride.id_course}`}>
                Voir le suivi de cette course
              </Link>

              {(ride.statut === "DEMANDEE" ||
                ride.statut === "ACCEPTEE") && (
                <button
                  type="button"
                  onClick={() => setRideToCancel(ride)}
                  disabled={cancellingId === ride.id_course}
                >
                  {cancellingId === ride.id_course
                    ? "Annulation..."
                    : "Annuler cette course"}
                </button>
              )}

              {rideToCancel && (
                <div className="ride-cancel-dialog" role="dialog" aria-modal="true" aria-labelledby="cancel-ride-title">
                  <div className="ride-cancel-dialog__panel">
                    <h2 id="cancel-ride-title">Annuler cette course ?</h2>
                    <p>
                      La course n° {rideToCancel.id_course} sera annulée. Cette action ne pourra pas être annulée.
                    </p>
                    <div className="ride-cancel-dialog__actions">
                      <button type="button" onClick={() => setRideToCancel(null)}>
                        Retour
                      </button>
                      <button
                        type="button"
                        className="button-danger"
                        onClick={() => handleCancel(rideToCancel.id_course)}
                        disabled={cancellingId === rideToCancel.id_course}
                      >
                        {cancellingId === rideToCancel.id_course ? "Annulation..." : "Confirmer l'annulation"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <hr />
            </article>
          ))}
        </section>
      )}
    </main>
  );
}

export default RideHistory;
