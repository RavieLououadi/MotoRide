import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/useAuth";
import ProfileAvatar from "../components/ProfileAvatar";
import LocationServicesConsent from "../components/LocationServicesConsent";
import RideMap from "../components/RideMap";
import { getRideHistory } from "../services/rideService";
import { getRideStatusLabel } from "../services/rideStatus";

const clientActions = [
  {
    title: "Réserver une course",
    description: "Indiquez votre départ et votre destination.",
    label: "Commander un trajet",
    path: "/rides/new",
    icon: "↗",
    primary: true
  },
  {
    title: "Mes courses",
    description: "Retrouvez vos trajets et leur statut.",
    label: "Voir mes courses",
    path: "/rides/history",
    icon: "◷"
  },
  {
    title: "Mon profil",
    description: "Gardez vos informations à jour.",
    label: "Gérer mon profil",
    path: "/client/profile",
    icon: "◎"
  }
];

function ClientDashboard() {
  const { user, token } = useAuth();
  const [rides, setRides] = useState([]);
  const [ridesLoading, setRidesLoading] = useState(true);
  const [ridesError, setRidesError] = useState("");
  const [locationServicesConsent, setLocationServicesConsent] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadRides() {
      try {
        const result = await getRideHistory(token);
        if (active) {
          setRides(result.rides || []);
        }
      } catch (error) {
        if (active) {
          setRidesError(error.message || "Impossible de charger vos courses.");
        }
      } finally {
        if (active) {
          setRidesLoading(false);
        }
      }
    }

    if (token) loadRides();

    return () => {
      active = false;
    };
  }, [token]);

  const recentRides = rides.slice(0, 3);
  const completedRides = rides.filter((ride) => ride.statut === "TERMINEE").length;
  const activeRides = rides.filter((ride) =>
    ["ACCEPTEE", "EN_COURS"].includes(ride.statut)
  );
  const trackedRide = activeRides.find((ride) => ride.statut === "EN_COURS") || activeRides[0] ||
    rides.find((ride) => ride.statut === "DEMANDEE");
  const ridesDisplayError = ridesError || (
    !token ? "Votre session a expiré. Reconnectez-vous pour voir vos courses." : ""
  );
  const rideStatusCounts = [
    { key: "TERMINEE", label: "Terminées", count: completedRides },
    { key: "ACTIVE", label: "Actives", count: activeRides.length },
    {
      key: "ANNULEE",
      label: "Annulées",
      count: rides.filter((ride) => ["ANNULEE", "ANNULEE_PAR_CLIENT", "ANNULEE_PAR_CONDUCTEUR"].includes(ride.statut)).length
    },
    {
      key: "DEMANDEE",
      label: "En attente",
      count: rides.filter((ride) => ride.statut === "DEMANDEE").length
    }
  ];
  const hasTrackedCoordinates = trackedRide &&
    [
      trackedRide.latitude_depart,
      trackedRide.longitude_depart,
      trackedRide.latitude_destination,
      trackedRide.longitude_destination
    ].every((coordinate) =>
      coordinate !== null &&
      coordinate !== undefined &&
      coordinate !== "" &&
      Number.isFinite(Number(coordinate))
    );
  const statusLabels = getRideStatusLabel;

  return (
    <main className="dashboard-page client-dashboard">
      <header className="dashboard-welcome">
        <div className="dashboard-welcome__copy">
          <p className="dashboard-eyebrow">VOTRE ESPACE PASSAGER</p>
          <h1>Bonjour{user?.prenom?.trim() ? ` ${user.prenom.trim()}` : ""} !</h1>
          <p>
            Réservez une course ou consultez l’état de vos trajets.
          </p>
        </div>
        <div className="dashboard-welcome__profile">
          <ProfileAvatar
            user={user}
            size="large"
            className="dashboard-welcome__avatar"
          />
          <div className="dashboard-welcome__identity">
            <strong>{[user?.prenom, user?.nom].filter(Boolean).join(" ") || "Passager MotoRide"}</strong>
            <span>Compte passager</span>
          </div>
        </div>
        <span className="dashboard-welcome__orb" aria-hidden="true" />
      </header>

      <section className="dashboard-actions" aria-labelledby="client-actions-title">
        <div className="dashboard-section-heading">
          <div>
            <p className="dashboard-eyebrow">ACCÈS RAPIDE</p>
            <h2 id="client-actions-title">Que souhaitez-vous faire ?</h2>
          </div>
          <p>Choisissez une action pour continuer.</p>
        </div>

        <div className="dashboard-action-grid">
          {clientActions.map((action) => (
            <article
              className={`dashboard-action-card${action.primary ? " dashboard-action-card--primary" : ""}`}
              key={action.path}
            >
              <h3>{action.title}</h3>
              <p>{action.description}</p>
              <Link to={action.path}>
                {action.label} <span aria-hidden="true">→</span>
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="client-overview-grid">
        <article className="client-statistics glass-panel">
          <div className="client-panel-heading">
            <div>
              <p className="dashboard-eyebrow">VOTRE ACTIVITÉ</p>
              <h2>Mes courses</h2>
            </div>
            <Link to="/rides/history">Tout voir <span aria-hidden="true">→</span></Link>
          </div>
          {ridesLoading && token ? (
            <p className="dashboard-inline-status">Chargement de vos courses...</p>
          ) : ridesDisplayError ? (
            <p className="dashboard-inline-status" role="alert">{ridesDisplayError}</p>
          ) : (
            <>
              <div className="client-statistics__metrics">
                <div><strong>{rides.length}</strong><span>Course{rides.length > 1 ? "s" : ""} au total</span></div>
                <div><strong>{completedRides}</strong><span>Terminée{completedRides > 1 ? "s" : ""}</span></div>
                <div><strong>{activeRides.length}</strong><span>Active{activeRides.length > 1 ? "s" : ""}</span></div>
              </div>
              <div className="client-status-chart" aria-label="Répartition des courses par statut">
                {rideStatusCounts.map((status) => (
                  <div className="client-status-chart__row" key={status.key}>
                    <span>{status.label}</span>
                    <span className="client-status-chart__track">
                      <span
                        className={`client-status-chart__bar client-status-chart__bar--${status.key.toLowerCase()}`}
                        style={{ width: `${rides.length ? status.count / rides.length * 100 : 0}%` }}
                      />
                    </span>
                    <strong>{status.count}</strong>
                  </div>
                ))}
              </div>
              <p className="client-statistics__caption">
                Répartition calculée à partir de vos courses enregistrées.
              </p>
            </>
          )}
        </article>

        <article className="client-recent-rides glass-panel">
          <div className="client-panel-heading">
            <div>
              <p className="dashboard-eyebrow">VOS DERNIERS TRAJETS</p>
              <h2>Courses récentes</h2>
            </div>
            <Link to="/rides/history">Voir tout <span aria-hidden="true">→</span></Link>
          </div>
          {ridesLoading && token ? (
            <p className="dashboard-inline-status">Chargement de vos courses...</p>
          ) : ridesDisplayError ? (
            <p className="dashboard-inline-status" role="alert">Vos courses ne sont pas disponibles pour le moment.</p>
          ) : recentRides.length ? (
            <div className="client-recent-rides__list">
              {recentRides.map((ride) => (
                <Link
                  className="client-recent-ride"
                  to={`/rides/${ride.id_course}`}
                  key={ride.id_course}
                >
                  <span className="client-recent-ride__route">
                    <strong>{ride.adresse_depart || "Départ à confirmer"}</strong>
                    <span>{ride.adresse_destination || "Destination à confirmer"}</span>
                  </span>
                  <span className={`ride-status ride-status--${ride.statut?.toLowerCase() || "default"}`}>
                    {statusLabels(ride.statut)}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="client-empty-rides">
              <span aria-hidden="true">⌁</span>
              <strong>Pas encore de course</strong>
              <p>Votre premier trajet apparaîtra ici après votre demande.</p>
              <Link to="/rides/new">Réserver une course <span aria-hidden="true">→</span></Link>
            </div>
          )}
        </article>
      </section>

      <section className="client-map-panel glass-panel">
        <div className="client-panel-heading">
          <div>
            <p className="dashboard-eyebrow">SUIVI DE COURSE</p>
            <h2>{trackedRide ? "Itinéraire de votre course" : "Réservez votre prochain trajet"}</h2>
          </div>
          {trackedRide && (
            <Link to={`/rides/${trackedRide.id_course}`}>
              Voir le suivi <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
        <div className={`client-map-panel__body${trackedRide ? "" : " client-map-panel__body--empty"}`}>
          {trackedRide && (
            <div className="client-map-panel__route">
              <div className="client-map-panel__route-stop">
                <span className="client-map-panel__route-point client-map-panel__route-point--start" aria-hidden="true" />
                <div className="client-map-panel__route-address">
                  <span>Départ</span>
                  <strong>{trackedRide.adresse_depart || "Adresse non renseignée"}</strong>
                </div>
              </div>
              <div className="client-map-panel__route-stop">
                <span className="client-map-panel__route-point client-map-panel__route-point--end" aria-hidden="true" />
                <div className="client-map-panel__route-address">
                  <span>Arrivée</span>
                  <strong>{trackedRide.adresse_destination || "Adresse non renseignée"}</strong>
                </div>
              </div>
            </div>
          )}
          {hasTrackedCoordinates ? (
            <>
              <LocationServicesConsent
                id="dashboard-location-consent"
                checked={locationServicesConsent}
                onChange={(event) => setLocationServicesConsent(event.target.checked)}
              />
              <div className="client-map-panel__map">
                <RideMap
                  depart={{
                    latitude: Number(trackedRide.latitude_depart),
                    longitude: Number(trackedRide.longitude_depart)
                  }}
                  destination={{
                    latitude: Number(trackedRide.latitude_destination),
                    longitude: Number(trackedRide.longitude_destination)
                  }}
                  enabled={locationServicesConsent}
                />
              </div>
            </>
          ) : (
            <div className="client-map-panel__map-empty">
              <span className="client-map-panel__map-empty-icon" aria-hidden="true">⌖</span>
              <strong>{trackedRide ? "Carte indisponible pour cette course" : "Aucune course à suivre"}</strong>
              <p>
                {trackedRide
                  ? "Les coordonnées de départ ou d’arrivée ne sont pas disponibles."
                  : "Après avoir réservé, l’itinéraire s’affichera ici dès qu’un conducteur aura accepté votre course."}
              </p>
              {!trackedRide && <Link to="/rides/new">Réserver une course <span aria-hidden="true">→</span></Link>}
            </div>
          )}
        </div>
        <p className="client-map-panel__disclaimer">
          {trackedRide
            ? `Statut actuel : ${statusLabels(trackedRide.statut)}.`
            : "Renseignez votre départ et votre destination pour commander une course."}
        </p>
      </section>

    </main>
  );
}

export default ClientDashboard;
