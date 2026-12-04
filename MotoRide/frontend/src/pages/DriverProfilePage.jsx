
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/useAuth";
import {
  getProfile,
  updateProfile,
  updateDriverLicense,
  updateDriverAvailability
} from "../services/userService";
import ProfilePhotoEditor from "../components/ProfilePhotoEditor";

function DriverProfilePage() {
  const { user, token, updateUser } = useAuth();

  const [formData, setFormData] = useState({
    nom: "",
    prenom: "",
    email: "",
    telephone: ""
  });

  const [numeroPermis, setNumeroPermis] = useState("");
  const [disponibilite, setDisponibilite] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingDriver, setSavingDriver] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Récupérer le profil du conducteur
  useEffect(() => {
    async function loadProfile() {
      try {
        const result = await getProfile(token);
        const user = result.user;

        setFormData({
          nom: user.nom || "",
          prenom: user.prenom || "",
          email: user.email || "",
          telephone: user.telephone || ""
        });

        setNumeroPermis(user.numero_permis || "");
        setDisponibilite(user.disponibilite || "");
      } catch (err) {
        setError(err.message || "Impossible de récupérer le profil");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [token]);

  // Modifier les champs personnels
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData(previous => ({
      ...previous,
      [name]: value
    }));
  };

  // Enregistrer les informations personnelles
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const result = await updateProfile(formData, token);
      const user = result.user;

      setFormData({
        nom: user.nom || "",
        prenom: user.prenom || "",
        email: user.email || "",
        telephone: user.telephone || ""
      });

      setNumeroPermis(user.numero_permis || "");
      setDisponibilite(user.disponibilite || "");

      updateUser(user);

      setSuccess("Profil modifié avec succès.");
    } catch (err) {
      setError(err.message || "Erreur lors de la modification du profil");
    } finally {
      setSaving(false);
    }
  };

  // Modifier le numéro de permis
  const handleLicenseSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");
    setSavingDriver(true);

    try {
      const result = await updateDriverLicense(numeroPermis, token);

      setNumeroPermis(result.user.numero_permis || "");
      setDisponibilite(result.user.disponibilite || "");

      updateUser(result.user);

      setSuccess("Numéro de permis modifié avec succès.");
    } catch (err) {
      setError(err.message || "Erreur lors de la modification du permis");
    } finally {
      setSavingDriver(false);
    }
  };

  // Modifier la disponibilité
  const handleAvailabilityChange = async (newStatus) => {
    setError("");
    setSuccess("");
    setSavingDriver(true);

    try {
      const result = await updateDriverAvailability(newStatus, token);

      setDisponibilite(result.user.disponibilite || "");
      setNumeroPermis(result.user.numero_permis || "");

      updateUser(result.user);

      setSuccess("Disponibilité modifiée avec succès.");
    } catch (err) {
      setError(err.message || "Erreur lors de la modification de la disponibilité");
    } finally {
      setSavingDriver(false);
    }
  };

  if (loading) {
    return <p>Chargement du profil...</p>;
  }

  return (
    <main className="profile-page">
      <h1>Mon profil conducteur</h1>

      <Link to="/driver">
        Retour au tableau de bord
      </Link>

      <ProfilePhotoEditor
        user={user}
        token={token}
        updateUser={updateUser}
        roleLabel="Conducteur"
      />

      <h2>Informations personnelles</h2>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="nom">Nom</label>
          <input
            id="nom"
            type="text"
            name="nom"
            value={formData.nom}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label htmlFor="prenom">Prénom</label>
          <input
            id="prenom"
            type="text"
            name="prenom"
            value={formData.prenom}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label htmlFor="email">Adresse email</label>
          <input
            id="email"
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label htmlFor="telephone">Téléphone</label>
          <input
            id="telephone"
            type="tel"
            name="telephone"
            value={formData.telephone}
            onChange={handleChange}
            required
          />
        </div>

        <button type="submit" disabled={saving}>
          {saving ? "Enregistrement..." : "Enregistrer les modifications"}
        </button>
      </form>

      {error && <p className="feedback-message feedback-message--error" role="alert">{error}</p>}
      {success && <p className="feedback-message feedback-message--success" role="status">{success}</p>}

      <h2>Informations conducteur</h2>

      <form onSubmit={handleLicenseSubmit}>
        <div>
          <label htmlFor="numeroPermis">Numéro de permis</label>
          <input
            id="numeroPermis"
            type="text"
            value={numeroPermis}
            onChange={(event) => setNumeroPermis(event.target.value)}
            required
          />
        </div>

        <button type="submit" disabled={savingDriver}>
          {savingDriver ? "Enregistrement..." : "Modifier le permis"}
        </button>
      </form>

      <h3>Ma disponibilité</h3>

      <p>
        Statut actuel : <strong>{disponibilite || "Non renseigné"}</strong>
      </p>

      <button
        type="button"
        disabled={savingDriver || disponibilite === "DISPONIBLE"}
        onClick={() => handleAvailabilityChange("DISPONIBLE")}
      >
        Passer disponible
      </button>

      <button
        type="button"
        disabled={savingDriver || disponibilite === "HORS_LIGNE"}
        onClick={() => handleAvailabilityChange("HORS_LIGNE")}
      >
        Passer hors ligne
      </button>

      {error && <p role="alert">{error}</p>}

      {success && <p>{success}</p>}
    </main>
  );
}

export default DriverProfilePage;
