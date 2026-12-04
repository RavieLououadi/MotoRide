import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import AuthShowcase from "../components/AuthShowcase";
import { resendVerification, verifyEmail } from "../services/authService";

function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(action) {
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const result = action === "verify"
        ? await verifyEmail(token)
        : await resendVerification(email.trim());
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
      <section className="auth-container auth-panel" aria-labelledby="verify-title">
        <div className="auth-panel__heading">
          <h1 id="verify-title">Confirmation de l’adresse e-mail</h1>
        </div>
        {token && (
          <button type="button" disabled={loading} onClick={() => submit("verify")}>
            Confirmer mon adresse
          </button>
        )}
        <form onSubmit={(event) => {
          event.preventDefault();
          submit("resend");
        }}>
          <label htmlFor="resend-email">Renvoyer un lien de confirmation</label>
          <input
            id="resend-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            disabled={loading}
          />
          <button type="submit" disabled={loading}>
            {loading ? "Envoi en cours..." : "Renvoyer le lien"}
          </button>
        </form>
        {message && <p className="feedback-message feedback-message--success" role="status">{message}</p>}
        {error && <p className="feedback-message feedback-message--error" role="alert">{error}</p>}
        <p className="auth-switch"><Link to="/login">Retour à la connexion</Link></p>
      </section>
    </main>
  );
}

export default VerifyEmailPage;
