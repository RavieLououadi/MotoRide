import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import AuthShowcase from "../components/AuthShowcase";
import { resetPassword } from "../services/authService";

function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const token = searchParams.get("token") || "";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const result = await resetPassword(token, password);
      setMessage(result.message);
      setPassword("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page auth-page--login">
      <AuthShowcase variant="login" />
      <section className="auth-container auth-panel" aria-labelledby="reset-title">
        <div className="auth-panel__heading">
          <h1 id="reset-title">Choisir un nouveau mot de passe</h1>
        </div>
        {token ? (
          <form onSubmit={handleSubmit}>
            <label htmlFor="reset-password">Nouveau mot de passe</label>
            <input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              disabled={loading}
            />
            <button type="submit" disabled={loading}>
              {loading ? "Modification en cours..." : "Modifier le mot de passe"}
            </button>
          </form>
        ) : (
          <p role="alert">Le lien de réinitialisation est absent ou invalide.</p>
        )}
        {message && <p className="feedback-message feedback-message--success" role="status">{message}</p>}
        {error && <p className="feedback-message feedback-message--error" role="alert">{error}</p>}
        <p className="auth-switch"><Link to="/login">Retour à la connexion</Link></p>
      </section>
    </main>
  );
}

export default ResetPasswordPage;
