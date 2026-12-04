
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/useAuth";
import ProfileAvatar from "../components/ProfileAvatar";
import LocationServicesConsent from "../components/LocationServicesConsent";
import RideMap from "../components/RideMap";
import AvailableRideCard from "../components/AvailableRideCard";
import ActiveRideCard from "../components/ActiveRideCard";
import RideDetailsPanel from "../components/RideDetailsPanel";
import { API_BASE_URL } from "../services/api";
import { updateDriverPosition } from "../services/rideService";
import "./DriverDashboard.css";

const REFRESH_INTERVAL_MS = 5000;
const POSITION_INTERVAL_MS = 5000;

function RideMapPanel({ ride, driverPosition = null }) {
  const [consent, setConsent] = useState(false);
  const depart = {
    latitude: Number(ride.latitude_depart),
    longitude: Number(ride.longitude_depart)
  };
  const destination = {
    latitude: Number(ride.latitude_destination),
    longitude: Number(ride.longitude_destination)
  };

  if (![depart.latitude, depart.longitude, destination.latitude, destination.longitude].every(Number.isFinite)) {
    return <p>La carte n’est pas disponible pour cette course.</p>;
  }

  return (
    <>
      <LocationServicesConsent
        id={`driver-map-consent-${ride.id_course}`}
        checked={consent}
        onChange={(event) => setConsent(event.target.checked)}
      />
      <RideMap
        depart={depart}
        destination={destination}
        driverPosition={driverPosition}
        enabled={consent}
        showSummary={false}
      />
    </>
  );
}

function DriverDashboard() {
  const { user, token } = useAuth();

  const [rides, setRides] = useState([]);
  const [myRides, setMyRides] = useState([]);
  const [rideHistory, setRideHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [processingRide, setProcessingRide] = useState(null);
  const [sharePosition, setSharePosition] = useState(false);
  const [localPosition, setLocalPosition] = useState(null);
  const [positionError, setPositionError] = useState("");
  const lastPositionSent = useRef(0);

  // RÉCUPÉRER LES COURSES DISPONIBLES, MES COURSES ET MON HISTORIQUE
  const loadDriverData = useCallback(async (silent = false) => {
    try {
      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      };

      const [availableResponse, myRidesResponse, historyResponse] =
        await Promise.all([
          fetch(`${API_BASE_URL}/rides/available`, {
            method: "GET",
            headers
          }),

          fetch(`${API_BASE_URL}/rides/my-rides`, {
            method: "GET",
            headers
          }),

          fetch(`${API_BASE_URL}/rides/driver-history`, {
            method: "GET",
            headers
          })
        ]);

      const availableData = await availableResponse.json();
      const myRidesData = await myRidesResponse.json();
      const historyData = await historyResponse.json();

      if (!availableResponse.ok) {
        throw new Error(
          availableData.message ||
          "Erreur de récupération des courses disponibles."
        );
      }

      if (!myRidesResponse.ok) {
        throw new Error(
          myRidesData.message ||
          "Erreur de récupération de vos courses."
        );
      }

      if (!historyResponse.ok) {
        throw new Error(
          historyData.message ||
          "Erreur de récupération de votre historique."
        );
      }

      setRides(availableData.rides || []);
      setMyRides(myRidesData.rides || []);
      setRideHistory(historyData.rides || []);

    } catch (err) {
      if (!silent) setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return undefined;

    loadDriverData();
    const timer = setInterval(() => loadDriverData(true), REFRESH_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [loadDriverData, token]);

  const activeRide = myRides[0] || null;
  const activeRideId = activeRide?.id_course ?? null;

  // Envoi périodique de la position du conducteur pendant la course
  useEffect(() => {
    if (!sharePosition || !activeRideId || !token || !navigator.geolocation) {
      return undefined;
    }

    const watchId = navigator.geolocation.watchPosition(
      async ({ coords }) => {
        const position = {
          latitude: coords.latitude,
          longitude: coords.longitude
        };

        setLocalPosition(position);
        setPositionError("");

        const now = Date.now();
        if (now - lastPositionSent.current < POSITION_INTERVAL_MS) return;
        lastPositionSent.current = now;

        try {
          await updateDriverPosition(activeRideId, position, token);
        } catch (err) {
          setPositionError(err.message);
        }
      },
      () => setPositionError("Position GPS indisponible. Autorisez la localisation dans votre navigateur."),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [sharePosition, activeRideId, token]);

  // ACCEPTER UNE COURSE
  const handleAcceptRide = async (rideId) => {
    try {
      setError("");
      setSuccess("");
      setProcessingRide(rideId);

      const response = await fetch(
        `${API_BASE_URL}/rides/${rideId}/accept`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Impossible d'accepter cette course.");
      }

      setSuccess(`La course n° ${rideId} a été acceptée avec succès !`);

      await loadDriverData();

    } catch (err) {
      setError(err.message);
    } finally {
      setProcessingRide(null);
    }
  };

  // DÉMARRER OU TERMINER UNE COURSE
  const handleRideAction = async (rideId, action) => {
    try {
      setError("");
      setSuccess("");
      setProcessingRide(rideId);

      const response = await fetch(
        `${API_BASE_URL}/rides/${rideId}/${action}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Impossible de modifier cette course.");
      }

      if (action === "start") {
        setSuccess(`La course n° ${rideId} a démarré avec succès !`);
      } else {
        setSuccess(`La course n° ${rideId} est terminée !`);
      }

      await loadDriverData();

    } catch (err) {
      setError(err.message);
    } finally {
      setProcessingRide(null);
    }
  };

  if (!token) {
    return <p role="alert">Vous devez être connecté pour accéder à cet espace.</p>;
  }

  return (
    <main className="dashboard-page driver-dashboard">
      <header className="dashboard-welcome">
        <div className="dashboard-welcome__copy">
          <p className="dashboard-eyebrow">VOTRE ESPACE CONDUCTEUR</p>
          <h1>Bienvenue{user?.prenom ? ` ${user.prenom}` : ""} !</h1>
          <p>
            Retrouvez vos courses, votre activité et vos revenus au même
            endroit. Bonne route avec MotoRide.
          </p>
        </div>
        <div className="dashboard-welcome__profile">
          <ProfileAvatar
            user={user}
            size="large"
            className="dashboard-welcome__avatar"
          />
          <div className="dashboard-welcome__identity">
            <strong>{[user?.prenom, user?.nom].filter(Boolean).join(" ") || "Conducteur MotoRide"}</strong>
            <span>Conducteur partenaire</span>
          </div>
        </div>
        <span className="dashboard-welcome__orb" aria-hidden="true" />
      </header>

      <section className="driver-dashboard-summary" aria-label="Résumé de votre activité">
        <article className="driver-summary-metric glass-panel">
          <div><strong>{loading ? "—" : rides.length}</strong><span>Courses disponibles</span></div>
        </article>
        <article className="driver-summary-metric glass-panel">
          <div><strong>{loading ? "—" : myRides.length}</strong><span>Courses attribuées</span></div>
        </article>
        <article className="driver-summary-metric glass-panel">
          <div><strong>{loading ? "—" : rideHistory.filter((ride) => ride.statut === "TERMINEE").length}</strong><span>Courses terminées</span></div>
        </article>
      </section>

      {error && (
        <p className="feedback-message feedback-message--error" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="feedback-message feedback-message--success" role="status">
          {success}
        </p>
      )}

      {loading && <p>Chargement des courses...</p>}

      {!loading && (
        <>
          {/* MES COURSES EN COURS - ACTIVE RIDES */}
          <section className="driver-section">
            <h2>Mes courses actives</h2>

            {myRides.length === 0 ? (
              <div className="empty-state">
                <p>Vous n'avez pas de course en cours actuellement.</p>
                <p>Les demandes disponibles apparaîtront ci-dessous.</p>
              </div>
            ) : (
              <div className="rides-list">
                {myRides.map((ride) => (
                  <div key={ride.id_course} className="ride-wrapper">
                    <ActiveRideCard
                      ride={ride}
                      onStart={() => handleRideAction(ride.id_course, "start")}
                      onEnd={() => handleRideAction(ride.id_course, "finish")}
                      isProcessing={processingRide === ride.id_course}
                      driverPosition={localPosition}
                    />
                    
                    {/* MAP */}
                    <div className="ride-map-container">
                      <RideMapPanel
                        ride={ride}
                        driverPosition={localPosition}
                      />
                      
                      <label className="position-sharing-toggle">
                        <input
                          type="checkbox"
                          checked={sharePosition}
                          onChange={(event) => setSharePosition(event.target.checked)}
                        />
                        📍 Partager ma position avec le client
                      </label>

                      {positionError && (
                        <p className="feedback-message feedback-message--error" role="alert">
                          ⚠️ {positionError}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <hr />

          {/* COURSES DISPONIBLES - AVAILABLE RIDES */}
          <section className="driver-section">
            <h2>Courses disponibles</h2>

            {rides.length === 0 ? (
              <div className="empty-state">
                <p>Aucune course disponible pour le moment.</p>
                <p>Revenez dans quelques instants.</p>
              </div>
            ) : (
              <div className="rides-list">
                {rides.map((ride) => (
                  <AvailableRideCard
                    key={ride.id_course}
                    ride={ride}
                    onAccept={handleAcceptRide}
                    isAccepting={processingRide === ride.id_course}
                  />
                ))}
              </div>
            )}
          </section>

          {/* HISTORIQUE - HISTORY */}
          <section className="driver-section">
            <h2>Historique de mes courses</h2>

            <p className="section-link">
              <Link to="/driver/history">
                → Consulter l'historique complet et détaillé
              </Link>
            </p>

            {rideHistory.length === 0 ? (
              <div className="empty-state">
                <p>Vous n'avez pas encore d'historique de courses.</p>
              </div>
            ) : (
              <div className="rides-history-grid">
                {rideHistory.slice(0, 5).map((ride) => (
                  <RideDetailsPanel
                    key={ride.id_course}
                    ride={ride}
                    showDriver={true}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

export default DriverDashboard;
