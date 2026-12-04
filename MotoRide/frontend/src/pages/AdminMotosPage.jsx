
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/useAuth";
import { API_BASE_URL } from "../services/api";


function AdminMotosPage() {
  const { token } = useAuth();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState(
    token ? "" : "Vous devez être connecté."
  );
  const [selectedRequest, setSelectedRequest] = useState(null);

  const [motoData, setMotoData] = useState({
    marque: "",
    modele: "",
    immatriculation: "",
    annee: "",
    couleur: ""
  });

  const [motifRefus, setMotifRefus] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [filter, setFilter] = useState("TOUTES");
  const [search, setSearch] = useState("");
  const [documentPreview, setDocumentPreview] = useState(null);
  const [verificationChecks, setVerificationChecks] = useState({
    readable: false,
    identity: false,
    licence: false,
    registration: false,
    insurance: false
  });

  const fetchRequests = useCallback(async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/motos/admin/requests`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Impossible de récupérer les demandes.");
      }

      setError("");
      setRequests(data.requests || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchRequests();
    }
  }, [fetchRequests, token]);

  async function openRequest(id) {
    try {
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_BASE_URL}/motos/admin/requests/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Impossible d'ouvrir la demande.");
      }

      setSelectedRequest(data.request);

      setMotoData({
        marque: "",
        modele: "",
        immatriculation: "",
        annee: "",
        couleur: ""
      });

      setMotifRefus("");
      setDocumentPreview(null);
      setVerificationChecks({
        readable: false,
        identity: false,
        licence: false,
        registration: false,
        insurance: false
      });
    } catch (err) {
      setError(err.message);
    }
  }

  async function openDocument(type) {
    try {
      setError("");
      setDocumentPreview(null);
      const response = await fetch(
        `${API_BASE_URL}/motos/admin/requests/${selectedRequest.id_demande_moto}/documents/${type}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Impossible d'ouvrir le document.");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      setDocumentPreview({
        url,
        type,
        mimeType: blob.type,
        name: type === "permis"
          ? "Permis de conduire"
          : type === "carte-grise"
            ? "Carte grise"
            : "Attestation d'assurance"
      });

    } catch (err) {
      setError(err.message);
    }
  }

  function handleMotoChange(event) {
    const { name, value } = event.target;

    setMotoData((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  async function validateRequest(event) {
    event.preventDefault();

    if (!selectedRequest) return;

    const allDocumentsChecked = Object.values(verificationChecks).every(Boolean);
    if (!allDocumentsChecked) {
      setError("Confirmez chaque point du contrôle documentaire avant de valider.");
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_BASE_URL}/motos/admin/requests/${selectedRequest.id_demande_moto}/validate`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            ...motoData,
            annee: Number(motoData.annee),
            verification_documentaire: {
              documents_verifies: true,
              controles: verificationChecks
            }
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Erreur lors de la validation.");
      }

      setMessage("La moto a été validée et enregistrée avec succès.");
      setSelectedRequest(null);

      await fetchRequests();

    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  async function refuseRequest(event) {
    event.preventDefault();

    if (!selectedRequest) return;

    if (!motifRefus.trim()) {
      setError("Le motif du refus est obligatoire.");
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_BASE_URL}/motos/admin/requests/${selectedRequest.id_demande_moto}/refuse`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            motif_refus: motifRefus
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Erreur lors du refus.");
      }

      setMessage("La demande a été refusée.");
      setSelectedRequest(null);

      await fetchRequests();

    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  const filteredRequests = requests.filter((request) => {
    const fullName =
      `${request.conducteur_prenom || ""} ${request.conducteur_nom || ""}`;

    const matchesSearch =
      fullName.toLowerCase().includes(search.toLowerCase()) ||
      (request.conducteur_email || "").toLowerCase().includes(search.toLowerCase()) ||
      String(request.id_demande_moto).includes(search);

    const matchesFilter =
      filter === "TOUTES" || request.statut === filter;

    return matchesSearch && matchesFilter;
  });

  function formatDate(date) {
    if (!date) return "—";

    return new Date(date).toLocaleString("fr-FR", {
      dateStyle: "short",
      timeStyle: "short"
    });
  }

  function statusClass(status) {
    if (status === "VALIDEE") return "validated";
    if (status === "REFUSEE") return "refused";
    return "pending";
  }

  function statusLabel(status) {
    if (status === "VALIDEE") return "Validée";
    if (status === "REFUSEE") return "Refusée";
    return "En attente";
  }

  return (
    <main className="admin-page">
      <header className="admin-page-header">
        <div>
          <p className="admin-eyebrow">ADMINISTRATION</p>
          <h1>Gestion des motos</h1>
          <p>
            Examine les demandes et gère les validations des motos.
          </p>
        </div>

        <button
          type="button"
          className="admin-secondary-button"
          onClick={fetchRequests}
        >
          Actualiser
        </button>
      </header>

      {message && (
        <div className="admin-success-message">
          {message}
        </div>
      )}

      {error && (
        <div className="admin-error-message">
          {error}
        </div>
      )}

      <section className="admin-summary-grid">
        <article className="admin-summary-card">
          <span>Total des demandes</span>
          <strong>{requests.length}</strong>
        </article>

        <article className="admin-summary-card">
          <span>En attente</span>
          <strong>
            {requests.filter((r) => r.statut === "EN_ATTENTE").length}
          </strong>
        </article>

        <article className="admin-summary-card">
          <span>Validées</span>
          <strong>
            {requests.filter((r) => r.statut === "VALIDEE").length}
          </strong>
        </article>

        <article className="admin-summary-card">
          <span>Refusées</span>
          <strong>
            {requests.filter((r) => r.statut === "REFUSEE").length}
          </strong>
        </article>
      </section>

      <section className="admin-content-card">
        <div className="admin-content-heading">
          <div>
            <h2>Demandes de validation</h2>
            <p>
              Liste des justificatifs transmis par les conducteurs.
            </p>
          </div>
        </div>

        <div className="admin-toolbar">
          <input
            type="search"
            placeholder="Rechercher un conducteur, un e-mail ou un numéro..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="TOUTES">Toutes les demandes</option>
            <option value="EN_ATTENTE">En attente</option>
            <option value="VALIDEE">Validées</option>
            <option value="REFUSEE">Refusées</option>
          </select>
        </div>

        {loading ? (
          <p className="admin-loading">
            Chargement des demandes...
          </p>
        ) : filteredRequests.length === 0 ? (
          <p className="admin-empty">
            Aucune demande trouvée.
          </p>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>N° demande</th>
                  <th>Conducteur</th>
                  <th>E-mail</th>
                  <th>Date de soumission</th>
                  <th>Statut</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredRequests.map((request) => (
                  <tr key={request.id_demande_moto}>
                    <td>#{request.id_demande_moto}</td>

                    <td>
                      {request.conducteur_prenom} {request.conducteur_nom}
                    </td>

                    <td>{request.conducteur_email}</td>

                    <td>{formatDate(request.date_soumission)}</td>

                    <td>
                      <span className={`admin-status ${statusClass(request.statut)}`}>
                        {statusLabel(request.statut)}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="admin-action-button"
                        onClick={() => openRequest(request.id_demande_moto)}
                      >
                        Voir détails
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedRequest && (
        <div className="admin-modal-overlay" role="presentation">
          <section
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="moto-request-title"
          >
            <div className="admin-modal-header">
              <div>
                <p className="admin-eyebrow">
                  DEMANDE #{selectedRequest.id_demande_moto}
                </p>

                <h2 id="moto-request-title">Détails de la demande</h2>
              </div>

              <button
                type="button"
                className="admin-close-button"
                onClick={() => {
                  if (documentPreview?.url) {
                    window.URL.revokeObjectURL(documentPreview.url);
                  }
                  setDocumentPreview(null);
                  setSelectedRequest(null);
                }}
              >
                ×
              </button>
            </div>

            <div className="admin-request-details">
              <p>
                <strong>Conducteur :</strong>{" "}
                {selectedRequest.conducteur_prenom} {selectedRequest.conducteur_nom}
              </p>

              <p>
                <strong>E-mail :</strong>{" "}
                {selectedRequest.conducteur_email}
              </p>

              <p>
                <strong>Numéro de permis :</strong>{" "}
                {selectedRequest.conducteur_numero_permis || "Non renseigné"}
              </p>

              <p>
                <strong>Soumise le :</strong>{" "}
                {formatDate(selectedRequest.date_soumission)}
              </p>

              <p>
                <strong>Statut :</strong>{" "}
                <span className={`admin-status ${statusClass(selectedRequest.statut)}`}>
                  {statusLabel(selectedRequest.statut)}
                </span>
              </p>

              {selectedRequest.motif_refus && (
                <p>
                  <strong>Motif du refus :</strong>{" "}
                  {selectedRequest.motif_refus}
                </p>
              )}
            </div>

            <div className="admin-document-actions">
              <button
                type="button"
                className="admin-secondary-button"
                onClick={() => openDocument("carte-grise")}
              >
                Voir la carte grise
              </button>

              <button
                type="button"
                className="admin-secondary-button"
                onClick={() => openDocument("permis")}
              >
                Voir le permis
              </button>

              <button
                type="button"
                className="admin-secondary-button"
                onClick={() => openDocument("assurance")}
              >
                Voir l'assurance
              </button>
            </div>

            {documentPreview && (
              <section className="document-preview" aria-label={documentPreview.name}>
                <div className="document-preview__heading">
                  <h3>{documentPreview.name}</h3>
                  <button
                    type="button"
                    className="admin-secondary-button"
                    onClick={() => {
                      window.URL.revokeObjectURL(documentPreview.url);
                      setDocumentPreview(null);
                    }}
                  >
                    Fermer l'aperçu
                  </button>
                </div>
                {documentPreview.mimeType === "application/pdf" ? (
                  <object
                    className="document-preview__viewer"
                    data={documentPreview.url}
                    type="application/pdf"
                    aria-label={`Aperçu de ${documentPreview.name}`}
                  >
                    <p>
                      Le navigateur ne peut pas afficher ce PDF.{" "}
                      <a href={documentPreview.url} target="_blank" rel="noreferrer">
                        Ouvrir dans un nouvel onglet
                      </a>
                    </p>
                  </object>
                ) : (
                  <img
                    className="document-preview__image"
                    src={documentPreview.url}
                    alt={documentPreview.name}
                  />
                )}
              </section>
            )}

            {selectedRequest.statut === "EN_ATTENTE" && (
              <section className="document-checklist" aria-labelledby="document-checklist-title">
                <h3 id="document-checklist-title">Contrôle manuel des documents</h3>
                <p>
                  Vérifiez les documents avec attention. Cette application contrôle le format technique,
                  mais la vérification de l'authenticité reste une responsabilité humaine.
                </p>
                {[
                  ["readable", "Les documents sont lisibles et complets."],
                  ["identity", "Le nom du conducteur correspond dans les pièces."],
                  ["licence", "Le permis est visible, lisible et compatible avec la conduite."],
                  ["registration", "La carte grise correspond aux informations de la moto."],
                  ["insurance", "L'assurance est lisible et semble valable."]
                ].map(([key, label]) => (
                  <label className="document-checklist__item" key={key}>
                    <input
                      type="checkbox"
                      checked={verificationChecks[key]}
                      onChange={(event) => setVerificationChecks((previous) => ({
                        ...previous,
                        [key]: event.target.checked
                      }))}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </section>
            )}

            {selectedRequest.statut === "EN_ATTENTE" && (
              <>
                <form
                  onSubmit={validateRequest}
                  className="admin-form"
                >
                  <h3>Informations de la moto</h3>

                  <div className="admin-form-grid">
                    <label>
                      Marque
                      <input
                        name="marque"
                        value={motoData.marque}
                        onChange={handleMotoChange}
                        required
                      />
                    </label>

                    <label>
                      Modèle
                      <input
                        name="modele"
                        value={motoData.modele}
                        onChange={handleMotoChange}
                        required
                      />
                    </label>

                    <label>
                      Immatriculation
                      <input
                        name="immatriculation"
                        value={motoData.immatriculation}
                        onChange={handleMotoChange}
                        required
                      />
                    </label>

                    <label>
                      Année
                      <input
                        type="number"
                        name="annee"
                        min="1900"
                        max={new Date().getFullYear() + 1}
                        value={motoData.annee}
                        onChange={handleMotoChange}
                        required
                      />
                    </label>

                    <label>
                      Couleur
                      <input
                        name="couleur"
                        value={motoData.couleur}
                        onChange={handleMotoChange}
                        required
                      />
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="admin-primary-button"
                    disabled={actionLoading}
                  >
                    {actionLoading ? "Validation..." : "Valider la moto"}
                  </button>
                </form>

                <form
                  onSubmit={refuseRequest}
                  className="admin-form admin-refusal-form"
                >
                  <h3>Refuser la demande</h3>

                  <label>
                    Motif du refus
                    <textarea
                      value={motifRefus}
                      onChange={(event) => setMotifRefus(event.target.value)}
                      placeholder="Explique pourquoi cette demande est refusée..."
                      maxLength={2000}
                      required
                    />
                  </label>

                  <button
                    type="submit"
                    className="admin-danger-button"
                    disabled={actionLoading}
                  >
                    {actionLoading ? "Traitement..." : "Refuser la demande"}
                  </button>
                </form>
              </>
            )}

            <div className="admin-modal-footer">
              <button
                type="button"
                className="admin-secondary-button"
                onClick={() => setSelectedRequest(null)}
              >
                Fermer
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default AdminMotosPage;
