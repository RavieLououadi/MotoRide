
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/useAuth";
import { getDriverEvaluations } from "../services/rideService";

function DriverEvaluationsPage() {
  const { token } = useAuth();

  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState(
    token ? "" : "Vous devez être connecté pour consulter vos évaluations."
  );

  useEffect(() => {
    async function loadEvaluations() {
      try {
        const response = await getDriverEvaluations(token);

        setError("");
        setEvaluations(response.evaluations || []);
      } catch (err) {
        setError(
          err.message || "Impossible de récupérer les évaluations."
        );
      } finally {
        setLoading(false);
      }
    }

    if (token) {
      loadEvaluations();
    }
  }, [token]);

  const average =
    evaluations.length > 0
      ? (
          evaluations.reduce(
            (total, evaluation) => total + Number(evaluation.note),
            0
          ) / evaluations.length
        ).toFixed(1)
      : "0.0";

  function displayStars(note) {
    const rating = Math.max(0, Math.min(5, Number(note) || 0));

    return "★".repeat(rating) + "☆".repeat(5 - rating);
  }

  function formatDate(date) {
    if (!date) return "Date indisponible";

    return new Date(date).toLocaleDateString("fr-FR");
  }

  return (
    <main className="driver-evaluations-page">
      <h1>Mes évaluations</h1>

      <p>
        Consultez les notes et les commentaires laissés par vos clients.
      </p>

      <Link to="/driver">
        ← Retour au tableau de bord
      </Link>

      <section className="driver-evaluations-summary">
        <h2>Ma note moyenne</h2>

        <p className="driver-evaluations-summary__score">
          {average} / 5
        </p>

        <p>
          <span className="driver-evaluations-stars">
            {displayStars(Math.round(Number(average)))}
          </span>
        </p>

        <p>
          {evaluations.length} évaluation(s) reçue(s)
        </p>
      </section>

      <section className="driver-evaluations-list">
        <h2>Les avis de mes clients</h2>

        {loading && <p>Chargement des évaluations...</p>}

        {error && (
          <p className="feedback-message feedback-message--error" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && evaluations.length === 0 && (
          <p>Vous n'avez pas encore reçu d'évaluation.</p>
        )}

        {!loading && !error && evaluations.length > 0 && (
          <div className="driver-evaluations-list__items">
            {evaluations.map((evaluation) => (
              <article
                key={evaluation.id_evaluation}
                className="driver-evaluation-card"
              >
                <h3>
                  {evaluation.client_prenom} {evaluation.client_nom}
                </h3>

                <p className="driver-evaluations-stars">
                  {displayStars(evaluation.note)}
                </p>

                <p>
                  <strong>Note :</strong> {evaluation.note}/5
                </p>

                <p>
                  <strong>Course n° :</strong> {evaluation.id_course}
                </p>

                <p>
                  <strong>Date :</strong> {formatDate(evaluation.date_fin)}
                </p>

                <p>
                  <strong>Commentaire :</strong>
                </p>

                <p>
                  {evaluation.commentaire
                    ? evaluation.commentaire
                    : "Aucun commentaire laissé."}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default DriverEvaluationsPage;
