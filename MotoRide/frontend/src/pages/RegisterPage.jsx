
import { useState } from "react";
import { Link } from "react-router";
import AuthShowcase from "../components/AuthShowcase";
import { register } from "../services/authService";

function RegisterPage() {
  const [form, setForm] = useState({
    nom: "",
    prenom: "",
    email: "",
    telephone: "",
    password: "",
    role: "CLIENT",
    numero_permis: ""
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);

    try {
      const data = await register({
        nom: form.nom.trim(),
        prenom: form.prenom.trim(),
        email: form.email.trim(),
        telephone: form.telephone.trim(),
        password: form.password,
        role: form.role,
        numero_permis: form.numero_permis.trim()
      });

      setMessage(data.message);

      setForm({
        nom: "",
        prenom: "",
        email: "",
        telephone: "",
        password: "",
        role: form.role,
        numero_permis: ""
      });
    } catch (err) {
      setError(
        err.message ||
        "Impossible de contacter le serveur. Vérifie que le backend est démarré."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page auth-page--register">
      <AuthShowcase variant="register" />

      <section
        className="auth-container register-container auth-panel"
        aria-labelledby="register-title"
      >
        <div className="auth-panel__heading">
          <h1 id="register-title">Créer un compte</h1>
          <p>Renseignez vos informations pour ouvrir votre espace MotoRide.</p>
        </div>

        <form className="register-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="register-nom">Nom</label>
            <input
              id="register-nom"
              name="nom"
              autoComplete="family-name"
              value={form.nom}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="register-prenom">Prénom</label>
            <input
              id="register-prenom"
              name="prenom"
              autoComplete="given-name"
              value={form.prenom}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="auth-field register-form__email">
            <label htmlFor="register-email">Adresse e-mail</label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="register-telephone">Téléphone</label>
            <input
              id="register-telephone"
              name="telephone"
              type="tel"
              autoComplete="tel"
              value={form.telephone}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="auth-field register-form__password">
            <label htmlFor="register-password">Mot de passe</label>
            <input
              id="register-password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange}
              minLength={8}
              required
              disabled={loading}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="register-role">Type de compte</label>
            <select
              id="register-role"
              name="role"
              value={form.role}
              onChange={handleChange}
              disabled={loading}
            >
              <option value="CLIENT">Client</option>
              <option value="CONDUCTEUR">Conducteur</option>
            </select>
          </div>

          {form.role === "CONDUCTEUR" && (
            <div className="register-driver-license">
              <label htmlFor="register-license">Numéro de permis</label>
              <input
                id="register-license"
                name="numero_permis"
                value={form.numero_permis}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>
          )}

          <button type="submit" className="auth-submit register-form__submit" disabled={loading}>
            {loading ? "Création en cours..." : "Créer mon compte"}
          </button>
        </form>

        {message && (
          <p className="feedback-message feedback-message--success" role="status">
            {message}
          </p>
        )}

        {error && (
          <p className="feedback-message feedback-message--error" role="alert">
            {error}
          </p>
        )}

        <p className="auth-switch">
          Déjà inscrit ? <Link to="/login">Se connecter</Link>
        </p>
      </section>
    </main>
  );
}

export default RegisterPage;
