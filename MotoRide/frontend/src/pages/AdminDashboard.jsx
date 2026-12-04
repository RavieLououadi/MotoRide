
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/useAuth";
import ProfileAvatar from "../components/ProfileAvatar";
import { API_BASE_URL } from "../services/api";

function AdminDashboard() {
  const { user, token } = useAuth();

  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchStatistics() {
      try {
        const response = await fetch(
          `${API_BASE_URL}/admin/statistics`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Impossible de récupérer les statistiques."
          );
        }

        setStatistics(data.statistics);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    if (token) fetchStatistics();

    return () => controller.abort();
  }, [token]);

  const formatNumber = (value) =>
    Number(value || 0).toLocaleString("fr-FR");

  const formatMoney = (value) =>
    Number(value || 0).toLocaleString("fr-FR", {
      style: "currency",
      currency: "EUR",
    });

  return (
    <main className="dashboard-page admin-dashboard">
      <header className="dashboard-welcome admin-dashboard-welcome">
        <div className="dashboard-welcome__copy">
          <p className="dashboard-eyebrow">CENTRE DE PILOTAGE</p>
          <h1>Bonjour{user?.prenom ? ` ${user.prenom}` : ""} !</h1>
          <p>
            Vue d’ensemble de MotoRide. Retrouvez les indicateurs clés et
            gérez votre plateforme depuis un seul endroit.
          </p>
        </div>
        <div className="dashboard-welcome__profile">
          <ProfileAvatar
            user={user}
            size="large"
            className="dashboard-welcome__avatar"
          />
          <div className="dashboard-welcome__identity">
            <strong>{[user?.prenom, user?.nom].filter(Boolean).join(" ") || "Administration MotoRide"}</strong>
            <span>Administrateur</span>
          </div>
        </div>
        <span className="dashboard-welcome__orb" aria-hidden="true" />
      </header>

      <section className="admin-statistics">
        <h2>Vue d'ensemble</h2>

        {loading && token && <p>Chargement des statistiques...</p>}

        {(error || !token) && (
          <p className="admin-error">
            {error || "Vous devez être connecté pour accéder aux statistiques."}
          </p>
        )}

        {!loading && statistics && (
          <div className="admin-statistics-grid">
            <article className="admin-stat-card">
              <h3>Utilisateurs</h3>
              <strong>
                {formatNumber(statistics.utilisateurs?.total_utilisateurs)}
              </strong>
              <p>
                {formatNumber(statistics.utilisateurs?.comptes_actifs)} comptes actifs
              </p>
              <Link to="/admin/users">Gérer les utilisateurs</Link>
            </article>

            <article className="admin-stat-card">
              <h3>Conducteurs</h3>
              <strong>
                {formatNumber(statistics.conducteurs?.total_conducteurs)}
              </strong>
              <p>Conducteurs inscrits</p>
              <Link to="/admin/drivers">Gérer les conducteurs</Link>
            </article>

            <article className="admin-stat-card">
              <h3>Motos</h3>
              <strong>
                {formatNumber(statistics.motos?.total_motos)}
              </strong>
              <p>
                {formatNumber(statistics.motos?.motos_validees)} motos validées
              </p>
              <Link to="/admin/motos">Voir les demandes</Link>
            </article>

            <article className="admin-stat-card">
              <h3>Courses</h3>
              <strong>
                {formatNumber(statistics.courses?.total_courses)}
              </strong>
              <p>
                {formatNumber(statistics.courses?.courses_terminees)} terminées
              </p>
            </article>

            <article className="admin-stat-card">
              <span aria-hidden="true">€</span>
              <h3>Revenus</h3>
              <strong>
                {formatMoney(statistics.courses?.revenu_total)}
              </strong>
              <p>Revenu total enregistré</p>
            </article>

            <article className="admin-stat-card">
              <span aria-hidden="true">☆</span>
              <h3>Note moyenne</h3>
              <strong>
                {Number(statistics.evaluations?.moyenne_notes || 0).toFixed(2)}/5
              </strong>
              <p>
                {formatNumber(statistics.evaluations?.total_evaluations)} évaluations
              </p>
            </article>
          </div>
        )}
      </section>

    </main>
  );
}

export default AdminDashboard;
