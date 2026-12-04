
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

import { useAuth } from "../context/useAuth";
import { getRideDetails } from "../services/rideService";
import {
  formatDistance,
  formatMinutes
} from "../services/rideFormat";
import LocationServicesConsent from "../components/LocationServicesConsent";
import RideMap from "../components/RideMap";
import RideDetailsPanel from "../components/RideDetailsPanel";
import { API_BASE_URL } from "../services/api";
import RideStatusBadge from "../components/RideStatusBadge";

const REFRESH_INTERVAL_MS = 5000;

function RideTrackingPage() {
  const { id } = useParams();
  const { token } = useAuth();

  const [ride, setRide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // États de l'évaluation
  const [note, setNote] = useState(5);
  const [commentaire, setCommentaire] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [evaluationSuccess, setEvaluationSuccess] = useState("");
  const [evaluationError, setEvaluationError] = useState("");
  const [evaluated, setEvaluated] = useState(false);
  const [locationServicesConsent, setLocationServicesConsent] = useState(false);

  const rideStatus = ride?.statut;
  const isActive = !rideStatus || ["DEMANDEE", "ACCEPTEE", "EN_COURS"].includes(rideStatus);

  // Chargement initial puis synchronisation automatique tant que la course est active
  useEffect(() => {
    if (!token || !id) return undefined;

    let cancelled = false;

    async function loadRide() {
      try {
        const result = await getRideDetails(id, token);
        if (cancelled) return;
        setRide(result.ride);
        setError("");
      } catch (err) {
        if (cancelled) return;
        setError(
          err.message || "Impossible de récupérer la course."
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadRide();

    if (!isActive) return () => { cancelled = true; };

    const timer = setInterval(loadRide, REFRESH_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [id, token, isActive]);

  // ENVOYER UNE ÉVALUATION
  const handleEvaluation = async (e) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      setEvaluationError("");
      setEvaluationSuccess("");

      const response = await fetch(
        `${API_BASE_URL}/rides/${id}/evaluation`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            note: Number(note),
            commentaire: commentaire.trim() || null
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Impossible d'envoyer l'évaluation."
        );
      }

      setEvaluated(true);
      setEvaluationSuccess("Votre évaluation a été enregistrée avec succès !");
      setCommentaire("");

    } catch (err) {
      setEvaluationError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && token && id) {
    return <p>Chargement du suivi de votre course...</p>;
  }

  if (!token || !id) {
    return <p role="alert">Vous devez être connecté pour consulter cette course.</p>;
  }

  if (error && !ride) {
    return <p role="alert">{error}</p>;
  }

  if (!ride) {
    return <p>Course introuvable.</p>;
  }

  const hasRideCoordinates = [
    ride.latitude_depart,
    ride.longitude_depart,
    ride.latitude_destination,
    ride.longitude_destination
  ].every((coordinate) =>
    coordinate !== null &&
    coordinate !== undefined &&
    coordinate !== "" &&
    Number.isFinite(Number(coordinate))
  );

  const departPoint = {
    latitude: Number(ride.latitude_depart),
    longitude: Number(ride.longitude_depart)
  };
  const destinationPoint = {
    latitude: Number(ride.latitude_destination),
    longitude: Number(ride.longitude_destination)
  };
  const driverPoint =
    ["ACCEPTEE", "EN_COURS"].includes(ride.statut) &&
    ride.latitude_conducteur !== null &&
    ride.latitude_conducteur !== undefined &&
    ride.longitude_conducteur !== null &&
    ride.longitude_conducteur !== undefined
      ? {
          latitude: Number(ride.latitude_conducteur),
          longitude: Number(ride.longitude_conducteur)
        }
      : null;

  return (
    <main className="ride-tracking-page">
      <h1>Suivi de votre course</h1>

      <p className="ride-tracking-reference">Course n° {ride.id_course}</p>

      <section className="ride-tracking-route">
        <div className="ride-tracking-route__heading">
          <div>
            <p className="dashboard-eyebrow">ITINÉRAIRE</p>
            <h2>Visualisation du trajet</h2>
          </div>
          <RideStatusBadge status={ride.statut} />
        </div>

        {hasRideCoordinates ? (
          <p className="ride-tracking-map-info">
            ✓ Carte disponible - Les détails complets s'affichent ci-dessous
          </p>
        ) : (
          <p className="ride-tracking-map-unavailable">
            ⚠️ La carte n'est pas disponible pour cette course.
          </p>
        )}
      </section>

      <section className="ride-tracking-details" aria-live="polite">
        <RideDetailsPanel 
          ride={ride}
          showDriver={true}
          showMap={true}
        >
          {hasRideCoordinates && (
            <>
              <LocationServicesConsent
                id="tracking-location-consent"
                checked={locationServicesConsent}
                onChange={(event) => setLocationServicesConsent(event.target.checked)}
              />
              <RideMap
                depart={departPoint}
                destination={destinationPoint}
                driverPosition={driverPoint}
                enabled={locationServicesConsent}
                showSummary={false}
              />
            </>
          )}
        </RideDetailsPanel>

        {ride.statut === "EN_COURS" && (
          <div className="ride-tracking-progress">
            <h3>📊 Progression du trajet</h3>
            {ride.suivi ? (
              <>
                <progress max="100" value={ride.suivi.progression_pct}>
                  {ride.suivi.progression_pct} %
                </progress>
                <p>Progression : {ride.suivi.progression_pct} %</p>
                <p>Distance restante : {formatDistance(ride.suivi.distance_restante_km)}</p>
                <p>Temps restant : {formatMinutes(ride.suivi.temps_restant_min)}</p>
              </>
            ) : (
              <p>⏳ En attente de la position du conducteur…</p>
            )}
          </div>
        )}
      </section>

      {/* FORMULAIRE D'ÉVALUATION */}
      {ride.statut === "TERMINEE" && ride.id_conducteur && (
        <section>
          <hr />

          <h2>Évaluer votre conducteur</h2>

          {evaluationSuccess && (
            <p className="feedback-message feedback-message--success" role="status">
              {evaluationSuccess}
            </p>
          )}

          {!evaluated && (
            <form onSubmit={handleEvaluation}>
              <label htmlFor="note">
                Votre note :
              </label>

              <select
                id="note"
                value={note}
                onChange={(e) => setNote(Number(e.target.value))}
                required
              >
                <option value={5}>5 étoiles - Excellent</option>
                <option value={4}>4 étoiles - Très bien</option>
                <option value={3}>3 étoiles - Bien</option>
                <option value={2}>2 étoiles - Moyen</option>
                <option value={1}>1 étoile - Insatisfaisant</option>
              </select>

              <br />
              <br />

              <label htmlFor="commentaire">
                Votre commentaire (facultatif) :
              </label>

              <br />

              <textarea
                id="commentaire"
                value={commentaire}
                onChange={(e) => setCommentaire(e.target.value)}
                placeholder="Donnez votre avis sur le conducteur..."
                rows={4}
                maxLength={2000}
              />

              {evaluationError && (
                <p className="feedback-message feedback-message--error" role="alert">
                  {evaluationError}
                </p>
              )}

              <br />

              <button type="submit" disabled={submitting}>
                {submitting
                  ? "Envoi en cours..."
                  : "Envoyer mon évaluation"}
              </button>
            </form>
          )}
        </section>
      )}

      <p>
        <Link to="/rides/history">
          Retour à mon historique
        </Link>
      </p>
    </main>
  );
}

export default RideTrackingPage;
