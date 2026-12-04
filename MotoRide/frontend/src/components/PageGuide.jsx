import { Link, useLocation } from "react-router";

const guides = [
  {
    match: (path) => path === "/rides/new",
    title: "Comment demander une course ?",
    description:
      "Saisissez une adresse de départ et choisissez une suggestion, puis faites de même pour la destination. Vérifiez le trajet sur la carte avant de valider la demande.",
    link: "/rides/history",
    label: "Suivre mes demandes"
  },
  {
    match: (path) => path === "/rides/history",
    title: "Vos courses précédentes",
    description:
      "Chaque carte correspond à une course. Ouvrez son suivi pour consulter son état et les informations du conducteur. Une course demandée ou acceptée peut être annulée depuis cette page.",
    link: "/rides/new",
    label: "Réserver une course"
  },
  {
    match: (path) => /^\/rides\/[^/]+$/.test(path),
    title: "Suivre une course",
    description:
      "Consultez le départ, la destination, le statut et les coordonnées du conducteur lorsqu’il est affecté. Une fois la course terminée, vous pouvez laisser une évaluation.",
    link: "/rides/history",
    label: "Retour à mes courses"
  },
  {
    match: (path) => path === "/driver/profile",
    title: "Gérer votre profil conducteur",
    description:
      "Maintenez vos coordonnées et votre numéro de permis à jour. Utilisez les commandes de disponibilité pour indiquer si vous pouvez recevoir des demandes.",
    link: "/driver",
    label: "Retour à mes courses"
  },
  {
    match: (path) => path === "/driver/motos",
    title: "Enregistrer une moto",
    description:
      "Consultez vos motos validées et l’état de vos demandes. Pour demander une validation, préparez les documents de carte grise et d’assurance et envoyez-les depuis le formulaire.",
    link: "/driver/profile",
    label: "Vérifier mon profil"
  },
  {
    match: (path) => path === "/driver/history",
    title: "Courses terminées et annulées",
    description:
      "Retrouvez les courses terminées ou annulées qui vous ont été attribuées, avec leurs itinéraires et leurs dates.",
    link: "/driver",
    label: "Retour à mes courses"
  },
  {
    match: (path) => path === "/driver/evaluations",
    title: "Notes et commentaires",
    description:
      "La note moyenne résume les évaluations reçues. Consultez les avis individuels pour comprendre le retour des passagers.",
    link: "/driver/statistics",
    label: "Voir mes statistiques"
  },
  {
    match: (path) => path === "/driver/statistics",
    title: "Revenus et courses",
    description:
      "Les indicateurs récapitulent les revenus et le nombre de courses. Les revenus mensuels permettent de comparer votre activité dans le temps.",
    link: "/driver/history",
    label: "Voir mon historique"
  },
  {
    match: (path) => path === "/admin/users",
    title: "Comptes utilisateurs",
    description:
      "Recherchez un utilisateur à l’aide de son nom, de son adresse e-mail ou de son rôle. Vérifiez le compte avant de modifier son statut.",
    link: "/admin",
    label: "Retour aux indicateurs"
  },
  {
    match: (path) => path === "/admin/drivers",
    title: "Gérer les conducteurs",
    description:
      "Consultez les profils, numéros de permis et disponibilités pour retrouver les informations des conducteurs inscrits.",
    link: "/admin/motos",
    label: "Vérifier les motos"
  },
  {
    match: (path) => path === "/admin/motos",
    title: "Valider les motos",
    description:
      "Examinez les documents transmis et les détails de la demande. Approuvez la demande si les pièces sont conformes ou indiquez clairement le motif d’un refus.",
    link: "/admin/drivers",
    label: "Voir les conducteurs"
  }
];

function PageGuide() {
  const { pathname } = useLocation();
  const guide = guides.find((item) => item.match(pathname));

  if (!guide) {
    return null;
  }

  return (
    <aside className="page-guide" aria-label="Aide pour cette page">
      <div className="page-guide__copy">
        <strong>{guide.title}</strong>
        <p>{guide.description}</p>
      </div>
      {guide.link && (
        <Link to={guide.link}>
          {guide.label} <span aria-hidden="true">→</span>
        </Link>
      )}
    </aside>
  );
}

export default PageGuide;
