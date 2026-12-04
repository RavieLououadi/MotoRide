
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../context/useAuth";
import { rolePaths } from "../routes/role-paths";
import AuthShowcase from "../components/AuthShowcase";

function LoginPage() {
  // ==========================================
  // 1. Contexte d'authentification et navigation
  // ==========================================

  const { login } = useAuth();
  const navigate = useNavigate();

  // ==========================================
  // 2. États du formulaire
  // ==========================================

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // ==========================================
  // 3. Authentification avec l'API REST
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Éviter les soumissions simultanées
    if (loading) return;

    setLoading(true);
    setMessage("");
    setError("");

    try {

      // Vérification des champs
      if (!email.trim() || !password) {
        throw new Error(
          "Veuillez renseigner votre email et votre mot de passe."
        );
      }

      // AuthContext appelle authService.js
      // qui envoie POST /api/auth/login à Express
      const connectedUser = await login(
        email.trim(),
        password
      );

      // Vérifier les informations retournées
      if (!connectedUser || !connectedUser.role) {
        throw new Error(
          "Réponse d'authentification invalide"
        );
      }

      // Déterminer la destination selon le rôle
      const destination = rolePaths[connectedUser.role];

      if (!destination) {
        throw new Error(
          "Rôle utilisateur non reconnu"
        );
      }

      // Effacer le mot de passe du formulaire
      setPassword("");

      // Message de confirmation
      setMessage(
        `Connexion réussie ! Bienvenue ${connectedUser.prenom}.`
      );

      // ======================================
      // 4. Redirection automatique selon le rôle
      // ======================================

      // CLIENT      -> /client
      // CONDUCTEUR  -> /driver
      // ADMIN       -> /admin

      navigate(destination, {
        replace: true
      });

    } catch (err) {

      console.error(
        "Erreur de connexion MotoRide :",
        err.message
      );

      setError(
        err.message || "Erreur lors de la connexion"
      );

    } finally {

      setLoading(false);

    }
  };

  // ==========================================
  // 5. Interface utilisateur React
  // ==========================================

  return (
    <main className="auth-page auth-page--login">
      <AuthShowcase variant="login" />

      <section
        className="auth-container login-container auth-panel"
        aria-labelledby="login-title"
      >
        <div className="auth-panel__heading">
          <h1 id="login-title">Connexion</h1>
          <p>Entrez vos identifiants pour accéder à votre espace.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="email">Adresse e-mail</label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="exemple@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
              disabled={loading}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="password">Mot de passe</label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="Votre mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              disabled={loading}
            />
          </div>

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? "Connexion en cours..." : "Se connecter"}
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

        <div className="auth-links">
          <Link to="/forgot-password">Mot de passe oublié ?</Link>
          <Link to="/verify-email">Renvoyer le lien de confirmation</Link>
        </div>

        <div className="auth-switch">
          <span>Nouveau sur MotoRide ?</span>
          <Link to="/register">Créer un compte</Link>
        </div>
      </section>
    </main>
  );
}

export default LoginPage;
