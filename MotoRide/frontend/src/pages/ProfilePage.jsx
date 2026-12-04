import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/useAuth";
import {
  getProfile,
  updateProfile
} from "../services/userService";
import ProfilePhotoEditor from "../components/ProfilePhotoEditor";

function ProfilePage() {
  const { user, token, updateUser } = useAuth();

  const [formData, setFormData] = useState({
    nom: "",
    prenom: "",
    email: "",
    telephone: ""
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Récupérer le profil
  useEffect(() => {
    async function loadProfile() {
      try {
        const result = await getProfile(token);

        setFormData({
          nom: result.user.nom || "",
          prenom: result.user.prenom || "",
          email: result.user.email || "",
          telephone: result.user.telephone || ""
        });

      } catch (err) {
        setError(
          err.message || "Impossible de récupérer le profil"
        );
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [token]);

  // Gérer les changements dans les champs
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Enregistrer les modifications
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const result = await updateProfile(formData, token);

      setFormData({
        nom: result.user.nom || "",
        prenom: result.user.prenom || "",
        email: result.user.email || "",
        telephone: result.user.telephone || ""
      });

      // Actualiser les informations dans AuthContext
      // et dans localStorage
      updateUser(result.user);

      setSuccess("Profil modifié avec succès.");

    } catch (err) {
      setError(
        err.message || "Erreur lors de la modification"
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p>Chargement du profil...</p>;
  }

  return (
    <main className="profile-page">
      <h1>Mon profil</h1>

      <Link to="/client">
        Retour au tableau de bord
      </Link>

      <ProfilePhotoEditor
        user={user}
        token={token}
        updateUser={updateUser}
        roleLabel="Client"
      />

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

        {error && <p className="feedback-message feedback-message--error" role="alert">{error}</p>}

        {success && <p className="feedback-message feedback-message--success" role="status">{success}</p>}

        <button type="submit" disabled={saving}>
          {saving
            ? "Enregistrement..."
            : "Enregistrer les modifications"}
        </button>
      </form>
    </main>
  );
}

export default ProfilePage;