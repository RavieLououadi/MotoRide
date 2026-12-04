import { Link } from "react-router";
import Brand from "../components/Brand";

const serviceSteps = [
  {
    title: "Indiquez vos adresses",
    description: "Saisissez le lieu de départ et votre destination."
  },
  {
    title: "Un conducteur accepte",
    description: "Votre demande apparaît parmi les courses disponibles."
  },
  {
    title: "Suivez votre course",
    description: "Consultez son statut et les coordonnées du conducteur."
  }
];

function LandingPage() {
  return (
    <div className="public-page landing-page">
      <header className="public-header">
        <Brand />
        <nav className="public-header__links" aria-label="Navigation principale">
          <Link to="/login">Connexion</Link>
          <Link to="/register" className="button-link">Créer mon compte</Link>
        </nav>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <div className="landing-hero__copy">
            <p className="eyebrow">MOTO-TAXI EN VILLE</p>
            <h1>Votre trajet, sans détour.</h1>
            <p className="landing-hero__intro">
              Indiquez votre départ et votre destination. Envoyez votre demande,
              puis suivez la course depuis votre compte.
            </p>
            <div className="landing-hero__actions">
              <Link to="/register" className="button-link button-link--primary">
                Créer un compte et réserver <span aria-hidden="true">→</span>
              </Link>
              <Link to="/login" className="landing-hero__secondary">
                J’ai déjà un compte
              </Link>
            </div>
          </div>

          <figure className="landing-hero__photo">
            <img
              src="/motoride-service-bike.jpg"
              alt="Un conducteur et son passager casqués roulent ensemble sur une moto en ville."
            />
            <figcaption className="landing-hero__brand">MotoRide</figcaption>
          </figure>
        </section>

        <section className="landing-about" aria-labelledby="landing-about-title">
          <div className="landing-about__intro">
            <p className="eyebrow">LA COURSE À MOTO</p>
            <h2 id="landing-about-title">
              Un trajet simple, du départ à l’arrivée.
            </h2>
            <p>
              MotoRide met en relation les passagers qui cherchent un trajet et
              les conducteurs qui prennent en charge les demandes.
            </p>
          </div>

          <div className="landing-about__grid">
            <article className="landing-about__card">
              <h3>Pour les passagers</h3>
              <p>
                Choisissez vos adresses, envoyez une demande et retrouvez les
                informations de votre course.
              </p>
              <Link to="/register">Créer un compte <span aria-hidden="true">→</span></Link>
            </article>
            <article className="landing-about__card">
              <h3>Pour les conducteurs</h3>
              <p>
                Consultez les demandes disponibles et gérez vos motos et vos
                courses depuis votre compte.
              </p>
              <Link to="/register">Créer un compte conducteur <span aria-hidden="true">→</span></Link>
            </article>
          </div>
        </section>

        <section className="landing-process" aria-labelledby="landing-process-title">
          <div className="landing-section-heading">
            <div>
              <h2 id="landing-process-title">Comment ça marche ?</h2>
            </div>
            <p>Organisez votre trajet simplement.</p>
          </div>

          <div className="landing-step-grid">
            {serviceSteps.map((step) => (
              <article className="landing-step" key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-driver">
          <div>
            <h2>Vous conduisez ?</h2>
            <p>Créez un compte conducteur pour consulter les demandes de courses.</p>
          </div>
          <Link to="/register" className="button-link button-link--secondary">
            Rejoindre MotoRide <span aria-hidden="true">→</span>
          </Link>
        </section>
      </main>

      <footer className="public-footer">
        <Brand compact />
        <span>© {new Date().getFullYear()} MotoRide</span>
        <Link to="/login">Accéder à mon espace</Link>
      </footer>
    </div>
  );
}

export default LandingPage;
