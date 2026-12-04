import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/useAuth";
import { getDriverStatistics } from "../services/rideService";

function DriverStatisticsPage() {
  const { token } = useAuth();

  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState(
    token ? "" : "Vous devez être connecté pour consulter vos statistiques."
  );

  useEffect(() => {
    async function loadStatistics() {
      try {
        const response = await getDriverStatistics(token);
        setError("");
        setStatistics(response.statistics || null);
      } catch (err) {
        setError(err.message || "Impossible de récupérer vos statistiques.");
      } finally {
        setLoading(false);
      }
    }

    if (token) {
      loadStatistics();
    }
  }, [token]);

  const summary = statistics?.summary || {};
  const monthly = statistics?.monthly || [];

  function formatMoney(amount) {
    return Number(amount || 0).toLocaleString("fr-FR", {
      style: "currency",
      currency: "EUR"
    });
  }

  function formatMonth(month) {
    if (!month) return "Mois indisponible";

    const [year, monthNumber] = month.split("-");

    return new Date(
      Number(year),
      Number(monthNumber) - 1
    ).toLocaleDateString("fr-FR", {
      month: "long",
      year: "numeric"
    });
  }

  return (
    <main className="driver-statistics-page">
      <h1>Mes revenus et statistiques</h1>

      <p>
        Consultez vos revenus et les statistiques de votre activité de conducteur.
      </p>

      <Link to="/driver">
        ← Retour au tableau de bord
      </Link>

      {loading && <p>Chargement de vos statistiques...</p>}

      {error && <p className="feedback-message feedback-message--error" role="alert">{error}</p>}

      {!loading && !error && statistics && (
        <>
          <section className="driver-statistics-grid">
            <article className="driver-statistics-card">
              <h2>Revenu total</h2>
              <p className="driver-statistics-card__value">
                {formatMoney(summary.revenu_total)}
              </p>
            </article>

            <article className="driver-statistics-card">
              <h2>Revenu moyen</h2>
              <p className="driver-statistics-card__value">
                {formatMoney(summary.revenu_moyen)}
              </p>
            </article>

            <article className="driver-statistics-card">
              <h2>Courses terminées</h2>
              <p className="driver-statistics-card__value">
                {summary.nombre_courses_terminees || 0}
              </p>
            </article>

            <article className="driver-statistics-card">
              <h2>Courses annulées</h2>
              <p className="driver-statistics-card__value">
                {summary.nombre_courses_annulees || 0}
              </p>
            </article>
          </section>

          <section className="driver-statistics-monthly">
            <h2>Mes revenus par mois</h2>

            {monthly.length === 0 ? (
              <p>Aucun revenu mensuel enregistré pour le moment.</p>
            ) : (
              monthly.map((item) => (
                <article
                  key={item.mois}
                  className="driver-statistics-card driver-statistics-card--monthly"
                >
                  <h3>{formatMonth(item.mois)}</h3>
                  <p>
                    <strong>Nombre de courses :</strong> {item.nombre_courses}
                  </p>
                  <p>
                    <strong>Revenu :</strong> {formatMoney(item.revenu)}
                  </p>
                </article>
              ))
            )}
          </section>
        </>
      )}
    </main>
  );
}

export default DriverStatisticsPage;