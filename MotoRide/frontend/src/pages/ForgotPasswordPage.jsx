import { useState } from "react";
import { Link } from "react-router";
import AuthShowcase from "../components/AuthShowcase";
import { requestPasswordReset } from "../services/authService";

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const result = await requestPasswordReset(email.trim());
      setMessage(result.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page auth-page--login">
      <AuthShowcase variant="login" />
      <section className="auth-container auth-panel" aria-labelledby="forgot-title">
        <div className="auth-panel__heading">
          <h1 id="forgot-title">Mot de passe oublié</h1>
          <p>Nous enverrons un lien temporaire si cette adresse correspond à un compte confirmé.</p>
        </div>
        <form onSubmit={handleSubmit}>
          <label htmlFor="forgot-email">Adresse e-mail</label>
          <input
            id="forgot-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            disabled={loading}
          />
          <button type="submit" disabled={loading}>
            {loading ? "Envoi en cours..." : "Envoyer le lien"}
          </button>
        </form>
        {message && <p className="feedback-message feedback-message--success" role="status">{message}</p>}
        {error && <p className="feedback-message feedback-message--error" role="alert">{error}</p>}
        <p className="auth-switch"><Link to="/login">Retour à la connexion</Link></p>
      </section>
    </main>
  );
}

export default ForgotPasswordPage;
