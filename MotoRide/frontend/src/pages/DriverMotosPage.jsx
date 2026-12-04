
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/useAuth";
import {
  submitMotoDocuments,
  getMyMotoRequests
} from "../services/rideService";
import { apiRequest } from "../services/api";

function DriverMotosPage() {
  const { token } = useAuth();

  const [carteGrise, setCarteGrise] = useState(null);
  const [permis, setPermis] = useState(null);
  const [assurance, setAssurance] = useState(null);

  const [requests, setRequests] = useState([]);
  const [motos, setMotos] = useState([]);

  const [loading, setLoading] = useState(Boolean(token));
  const [submitting, setSubmitting] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState(
    token ? "" : "Vous devez être connecté."
  );

  // Récupérer les demandes et les motos validées
  const loadData = useCallback(async () => {
    try {
      const [requestsData, motosData] = await Promise.all([
        getMyMotoRequests(token),
        apiRequest("/motos/my-motos", { method: "GET" }, token)
      ]);

      setError("");
      setRequests(requestsData.requests || []);
      setMotos(motosData.motos || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      loadData();
    }
  }, [loadData, token]);

  // Envoyer les documents
  async function handleSubmit(event) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!carteGrise || !permis || !assurance) {
      setError("Veuillez sélectionner la carte grise, le permis et l'assurance.");
      return;
    }

    try {
      setSubmitting(true);

      const data = await submitMotoDocuments(
        carteGrise,
        permis,
        assurance,
        token
      );

      setMessage(data.message);

      setCarteGrise(null);
      setPermis(null);
      setAssurance(null);

      event.target.reset();

      setLoading(true);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  // Afficher le statut
  function getStatusLabel(status) {
    switch (status) {
      case "EN_ATTENTE":
        return "En attente de validation";
      case "VALIDEE":
        return "Demande validée";
      case "REFUSEE":
        return "Demande refusée";
      default:
        return status;
    }
  }

  const pendingRequest = requests.some(
    (request) => request.statut === "EN_ATTENTE"
  );

  return (
    <main className="driver-motos-page">
      <Link to="/driver">
        ← Retour à mon espace conducteur
      </Link>

      <h1>Mes motos</h1>

      <p>
        Consultez vos motos validées et gérez vos demandes
        de validation.
      </p>

      {error && (
        <p className="feedback-message feedback-message--error" role="alert">
          {error}
        </p>
      )}

      {message && (
        <p className="feedback-message feedback-message--success" role="status">
          {message}
        </p>
      )}

      <hr />

      {/* MES MOTOS VALIDÉES */}

      <h2>Mes motos validées</h2>

      {loading ? (
        <p>Chargement des motos...</p>
      ) : motos.length === 0 ? (
        <p>
          Vous n'avez pas encore de moto validée.
        </p>
      ) : (
        motos.map((moto) => (
          <article
            key={moto.id_moto}
            className="driver-moto-card"
          >
            <h3>
              {moto.marque} {moto.modele}
            </h3>

            <p>
              <strong>Immatriculation :</strong>{" "}
              {moto.immatriculation}
            </p>

            <p>
              <strong>Année :</strong> {moto.annee}
            </p>

            <p>
              <strong>Couleur :</strong> {moto.couleur}
            </p>

            <p>
              <strong>Statut :</strong>{" "}
              <span className="admin-status admin-status--approved">
                {getStatusLabel(moto.statut_validation)}
              </span>
            </p>

            {moto.date_validation && (
              <p>
                <strong>Date de validation :</strong>{" "}
                {new Date(moto.date_validation).toLocaleDateString("fr-FR")}
              </p>
            )}
          </article>
        ))
      )}

      <hr />

      {/* AJOUTER UNE MOTO */}

      <h2>Ajouter une moto</h2>

      {pendingRequest ? (
        <p>
          Vous avez déjà une demande en attente.
          Attendez sa validation avant de déposer une nouvelle demande.
        </p>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="driver-motos-upload-field">
            <label>
              Carte grise
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(event) =>
                setCarteGrise(event.target.files[0] || null)
              }
              required
            />
            {assurance && (
              <span className="document-file-preview">
                {assurance.name} · {Math.ceil(assurance.size / 1024)} Ko
              </span>
            )}
            {carteGrise && (
              <span className="document-file-preview">
                {carteGrise.name} · {Math.ceil(carteGrise.size / 1024)} Ko
              </span>
            )}
          </div>

          <div className="driver-motos-upload-field">
            <label>
              Permis de conduire
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(event) =>
                setPermis(event.target.files[0] || null)
              }
              required
            />
            {permis && (
              <span className="document-file-preview">
                {permis.name} · {Math.ceil(permis.size / 1024)} Ko
              </span>
            )}
          </div>

          <div className="driver-motos-upload-field">
            <label>
              Attestation d'assurance
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(event) =>
                setAssurance(event.target.files[0] || null)
              }
              required
            />
          </div>

          <p>
            Formats acceptés : PDF, JPG et PNG.
            Taille maximale : 5 Mo par document.
          </p>

          <button type="submit" disabled={submitting}>
            {submitting
              ? "Envoi en cours..."
              : "Envoyer mes documents"}
          </button>
        </form>
      )}

      <hr />

      {/* HISTORIQUE DES DEMANDES */}

      <h2>Mes demandes de validation</h2>

      {loading ? (
        <p>Chargement des demandes...</p>
      ) : requests.length === 0 ? (
        <p>Vous n'avez pas encore envoyé de demande.</p>
      ) : (
        requests.map((request) => (
          <article
            key={request.id_demande_moto}
            className="driver-moto-card"
          >
            <h3>
              Demande n° {request.id_demande_moto}
            </h3>

            <p>
              <strong>Statut :</strong>{" "}
              <span className={`admin-status ${request.statut === "VALIDEE" ? "admin-status--approved" : request.statut === "REFUSEE" ? "admin-status--rejected" : "admin-status--pending"}`}>
                {getStatusLabel(request.statut)}
              </span>
            </p>

            <p>
              <strong>Date de dépôt :</strong>{" "}
              {new Date(request.date_soumission).toLocaleDateString("fr-FR")}
            </p>

            {request.date_traitement && (
              <p>
                <strong>Date de traitement :</strong>{" "}
                {new Date(request.date_traitement).toLocaleDateString("fr-FR")}
              </p>
            )}

            {request.statut === "REFUSEE" && (
              <p className="feedback-message feedback-message--error">
                <strong>Motif du refus :</strong>{" "}
                {request.motif_refus || "Aucun motif indiqué."}
              </p>
            )}
          </article>
        ))
      )}
    </main>
  );
}

export default DriverMotosPage;
