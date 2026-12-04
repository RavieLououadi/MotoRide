import { useEffect, useState } from "react";
import { Link } from "react-router";

import AddressAutocomplete from "../components/AddressAutocomplete";
import LocationServicesConsent from "../components/LocationServicesConsent";
import RideMap from "../components/RideMap";
import { useAuth } from "../context/useAuth";
import { createRide, estimateRide } from "../services/rideService";
import {
  formatDistance,
  formatEuro,
  formatMinutes
} from "../services/rideFormat";

function RideRequestPage() {
  const { token } = useAuth();
  const [depart, setDepart] = useState(null);
  const [destination, setDestination] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [createdRideId, setCreatedRideId] = useState(null);
  const [locationServicesConsent, setLocationServicesConsent] = useState(false);
  const [estimateState, setEstimateState] = useState({
    key: "",
    data: null,
    error: ""
  });

  const estimateKey =
    depart && destination
      ? [
          depart.latitude,
          depart.longitude,
          destination.latitude,
          destination.longitude
        ].join(",")
      : "";
  const estimateReady = estimateKey !== "" && estimateState.key === estimateKey;
  const estimate = estimateReady ? estimateState.data : null;
  const estimateError = estimateReady ? estimateState.error : "";
  const estimating = estimateKey !== "" && !estimateReady;
  const sameLocation =
    estimateKey !== "" &&
    depart.latitude === destination.latitude &&
    depart.longitude === destination.longitude;

  useEffect(() => {
    if (!estimateKey || !token || !locationServicesConsent || sameLocation) {
      return undefined;
    }

    const controller = new AbortController();

    estimateRide({ depart, destination }, token, { signal: controller.signal })
      .then((result) => {
        setEstimateState({ key: estimateKey, data: result.estimate, error: "" });
      })
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        setEstimateState({
          key: estimateKey,
          data: null,
          error: requestError.message || "Impossible d’estimer le tarif."
        });
      });

    return () => controller.abort();
    // depart et destination sont couverts par estimateKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estimateKey, token, locationServicesConsent, sameLocation]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    setCreatedRideId(null);

    if (!depart || !destination) {
      setError("Sélectionnez une adresse de départ et une destination.");
      return;
    }

    if (!locationServicesConsent) {
      setError("Autorisez les services d’adresse et de carte pour continuer.");
      return;
    }

    if (
      depart.latitude === destination.latitude &&
      depart.longitude === destination.longitude
    ) {
      setError("Le départ et la destination doivent être différents.");
      return;
    }

    if (!token) {
      setError("Votre session a expiré. Reconnectez-vous pour continuer.");
      return;
    }

    setLoading(true);

    try {
      const result = await createRide({ depart, destination }, token);
      setCreatedRideId(result.ride.id_course);
      setMessage(`Votre demande n°${result.ride.id_course} a bien été envoyée.`);
      setDepart(null);
      setDestination(null);
    } catch (requestError) {
      setError(requestError.message || "Impossible d’envoyer la demande. Réessayez.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="ride-request-page">
      <header className="ride-request-heading">
        <Link className="ride-request-back" to="/client">
          <span aria-hidden="true">←</span> Mon espace
        </Link>
        <div>
          <p className="eyebrow">NOUVELLE COURSE</p>
          <h1>Où souhaitez-vous aller ?</h1>
          <p>Indiquez votre départ et votre destination pour envoyer une demande.</p>
        </div>
      </header>

      <div className="ride-request-layout">
        <form className="ride-request-form" onSubmit={handleSubmit}>
          <div className="ride-request-form__title">
            <div>
              <h2>Votre trajet</h2>
              <p>Choisissez les deux adresses dans la liste proposée.</p>
            </div>
          </div>

          <LocationServicesConsent
            id="ride-location-consent"
            checked={locationServicesConsent}
            required
            onChange={(event) => {
              setLocationServicesConsent(event.target.checked);
              setError("");
            }}
          />

          <div className="ride-request-addresses">
            <AddressAutocomplete
              id="ride-depart"
              label="Départ"
              placeholder="Ex. Gare du Nord, Paris"
              enabled={locationServicesConsent}
              onSelect={(address) => {
                setDepart(address);
                setMessage("");
                setCreatedRideId(null);
              }}
            />
            <AddressAutocomplete
              id="ride-destination"
              label="Destination"
              placeholder="Ex. Tour Eiffel, Paris"
              enabled={locationServicesConsent}
              onSelect={(address) => {
                setDestination(address);
                setMessage("");
                setCreatedRideId(null);
              }}
            />
          </div>

          <p className="ride-request-note">
            Vérifiez les adresses avant d’envoyer votre demande.
          </p>

          {(depart || destination) && (
            <dl className="ride-request-estimate" aria-live="polite">
              <div>
                <dt>Départ</dt>
                <dd>{depart?.adresse || "À sélectionner"}</dd>
              </div>
              <div>
                <dt>Destination</dt>
                <dd>{destination?.adresse || "À sélectionner"}</dd>
              </div>
              {estimating && <p>Calcul du trajet et du tarif…</p>}
              {estimateError && (
                <p className="feedback-message feedback-message--error" role="alert">
                  {estimateError}
                </p>
              )}
              {estimate && (
                <>
                  <div>
                    <dt>Distance</dt>
                    <dd>{formatDistance(estimate.distance_km)}</dd>
                  </div>
                  <div>
                    <dt>Durée estimée</dt>
                    <dd>{formatMinutes(estimate.duree_estimee_min)}</dd>
                  </div>
                  <div>
                    <dt>Tarif estimé</dt>
                    <dd><strong>{formatEuro(estimate.tarif_estime)}</strong></dd>
                  </div>
                </>
              )}
            </dl>
          )}

          {error && (
            <p className="feedback-message feedback-message--error" role="alert">
              {error}
            </p>
          )}

          {message && (
            <div className="ride-request-confirmation" role="status">
              <p>{message}</p>
              {createdRideId !== null && (
                <Link to={`/rides/${createdRideId}`}>
                  Voir ma course <span aria-hidden="true">→</span>
                </Link>
              )}
            </div>
          )}

          <button
            className="ride-request-submit"
            type="submit"
            disabled={loading || (Boolean(estimateKey) && !estimate)}
          >
            {loading
              ? "Envoi de la demande…"
              : estimate
                ? `Confirmer la course — ${formatEuro(estimate.tarif_estime)}`
                : "Envoyer la demande"}
            {!loading && <span aria-hidden="true">→</span>}
          </button>
        </form>

        <section className="ride-request-map-panel" aria-labelledby="ride-map-title">
          <div className="ride-request-map-panel__heading">
            <div>
              <h2 id="ride-map-title">Aperçu du trajet</h2>
              <p>
                {depart && destination
                  ? "Vérifiez l’itinéraire avant de confirmer."
                  : "La carte se met à jour lorsque vous choisissez vos adresses."}
              </p>
            </div>
          </div>
          <RideMap
            depart={depart}
            destination={destination}
            enabled={locationServicesConsent}
            showSummary={false}
          />
        </section>
      </div>

      <Link className="ride-request-footer-link" to="/client">
        Retour à mon espace client
      </Link>
    </main>
  );
}

export default RideRequestPage;
