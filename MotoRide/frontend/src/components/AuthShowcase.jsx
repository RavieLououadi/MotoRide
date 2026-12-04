import Brand from "./Brand";

const showcases = {
  login: {
    title: "Réservez votre course.",
    introduction: "Accédez à votre espace pour réserver, suivre vos courses ou gérer vos trajets."
  },
  register: {
    title: "Rejoignez MotoRide.",
    introduction: "Créez un compte adapté à votre profil passager ou conducteur."
  }
};

function AuthShowcase({ variant, inert = false }) {
  const content = showcases[variant];

  return (
    <aside
      className={`auth-showcase auth-showcase--${variant}`}
      aria-labelledby="auth-showcase-title"
      inert={inert}
    >
      <Brand />

      <div className="auth-showcase__intro">
        <h2 id="auth-showcase-title">{content.title}</h2>
        <p>{content.introduction}</p>
      </div>
    </aside>
  );
}

export default AuthShowcase;
