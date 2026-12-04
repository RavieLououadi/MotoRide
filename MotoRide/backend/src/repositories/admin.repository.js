
const pool = require("../config/database");

// ==========================================
// 1. RÉCUPÉRER TOUS LES UTILISATEURS
// ==========================================

async function getAllUsers() {
  const [rows] = await pool.execute(`
    SELECT
      u.id_utilisateur,
      u.nom,
      u.prenom,
      u.email,
      u.telephone,
      u.actif,
      u.date_creation,

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM administrateur a
          WHERE a.id_admin = u.id_utilisateur
        ) THEN 'ADMIN'

        WHEN EXISTS (
          SELECT 1
          FROM conducteur co
          WHERE co.id_conducteur = u.id_utilisateur
        ) THEN 'CONDUCTEUR'

        WHEN EXISTS (
          SELECT 1
          FROM client cl
          WHERE cl.id_client = u.id_utilisateur
        ) THEN 'CLIENT'

        ELSE 'INCONNU'
      END AS role

    FROM utilisateur u
    ORDER BY u.id_utilisateur DESC
  `);

  return rows;
}

// ==========================================
// 2. RÉCUPÉRER UN UTILISATEUR
// ==========================================

async function getUserById(userId) {
  const [rows] = await pool.execute(
    `SELECT
       u.id_utilisateur,
       u.nom,
       u.prenom,
       u.email,
       u.telephone,
       u.actif,
       u.date_creation
     FROM utilisateur u
     WHERE u.id_utilisateur = ?`,
    [userId]
  );

  return rows[0] || null;
}

// ==========================================
// 3. ACTIVER / DÉSACTIVER UN COMPTE
// ==========================================

async function updateUserStatus(userId, actif) {
  const [result] = await pool.execute(
    `UPDATE utilisateur
     SET actif = ?
     WHERE id_utilisateur = ?`,
    [actif, userId]
  );

  return result.affectedRows > 0;
}

// ==========================================
// 4. RÉCUPÉRER TOUS LES CONDUCTEURS
// ==========================================

async function getAllDrivers() {
  const [rows] = await pool.execute(
    `SELECT
       u.id_utilisateur,
       u.nom,
       u.prenom,
       u.email,
       u.telephone,
       u.actif,
       co.numero_permis,
       co.disponibilite

     FROM conducteur co

     INNER JOIN utilisateur u
       ON co.id_conducteur = u.id_utilisateur

     ORDER BY u.id_utilisateur DESC`
  );

  return rows;
}

// ==========================================
// 5. RÉCUPÉRER TOUTES LES COURSES
// ==========================================

async function getAllRides() {
  const [rows] = await pool.execute(
    `SELECT
       c.id_course,
       c.id_client,
       c.id_conducteur,
       c.date_demande,
       c.date_debut,
       c.date_fin,
       c.distance_km,
       c.duree_estimee_min,
       c.tarif_estime,
       c.tarif_final,
       c.statut,

       depart.adresse AS adresse_depart,
       destination.adresse AS adresse_destination,

       client.nom AS client_nom,
       client.prenom AS client_prenom,

       conducteur.nom AS conducteur_nom,
       conducteur.prenom AS conducteur_prenom

     FROM course c

     INNER JOIN pos depart
       ON c.id_position_depart = depart.id_position

     INNER JOIN pos destination
       ON c.id_position_destination = destination.id_position

     INNER JOIN utilisateur client
       ON c.id_client = client.id_utilisateur

     LEFT JOIN utilisateur conducteur
       ON c.id_conducteur = conducteur.id_utilisateur

     ORDER BY c.id_course DESC`
  );

  return rows;
}

// ==========================================
// 6. RÉCUPÉRER TOUTES LES ÉVALUATIONS
// ==========================================

async function getAllEvaluations() {
  const [rows] = await pool.execute(
    `SELECT
       e.id_evaluation,
       e.note,
       e.commentaire,
       e.id_course,
       e.id_client,
       e.id_conducteur,

       client.nom AS client_nom,
       client.prenom AS client_prenom,

       conducteur.nom AS conducteur_nom,
       conducteur.prenom AS conducteur_prenom

     FROM evaluation e

     INNER JOIN utilisateur client
       ON e.id_client = client.id_utilisateur

     INNER JOIN utilisateur conducteur
       ON e.id_conducteur = conducteur.id_utilisateur

     ORDER BY e.id_evaluation DESC`
  );

  return rows;
}

// ==========================================
// 7. RÉCUPÉRER LES STATISTIQUES GÉNÉRALES
// ==========================================

async function getDashboardStatistics() {
  const [userRows] = await pool.execute(`
    SELECT
      COUNT(*) AS total_utilisateurs,
      SUM(CASE WHEN actif = 1 THEN 1 ELSE 0 END) AS comptes_actifs,
      SUM(CASE WHEN actif = 0 THEN 1 ELSE 0 END) AS comptes_inactifs
    FROM utilisateur
  `);

  const [driverRows] = await pool.execute(`
    SELECT COUNT(*) AS total_conducteurs
    FROM conducteur
  `);

  const [clientRows] = await pool.execute(`
    SELECT COUNT(*) AS total_clients
    FROM client
  `);

  const [motoRows] = await pool.execute(`
    SELECT
      COUNT(*) AS total_motos,
      SUM(CASE WHEN statut_validation = 'VALIDEE' THEN 1 ELSE 0 END) AS motos_validees,
      SUM(CASE WHEN statut_validation = 'EN_ATTENTE' THEN 1 ELSE 0 END) AS motos_en_attente,
      SUM(CASE WHEN statut_validation = 'REFUSEE' THEN 1 ELSE 0 END) AS motos_refusees
    FROM moto
  `);

  const [rideRows] = await pool.execute(`
    SELECT
      COUNT(*) AS total_courses,
      SUM(CASE WHEN statut = 'DEMANDEE' THEN 1 ELSE 0 END) AS courses_demandees,
      SUM(CASE WHEN statut = 'ACCEPTEE' THEN 1 ELSE 0 END) AS courses_acceptees,
      SUM(CASE WHEN statut = 'EN_COURS' THEN 1 ELSE 0 END) AS courses_en_cours,
      SUM(CASE WHEN statut = 'TERMINEE' THEN 1 ELSE 0 END) AS courses_terminees,
      SUM(CASE WHEN statut = 'ANNULEE' THEN 1 ELSE 0 END) AS courses_annulees,

      COALESCE(
        SUM(
          CASE
            WHEN statut = 'TERMINEE'
            THEN COALESCE(tarif_final, tarif_estime, 0)
            ELSE 0
          END
        ),
        0
      ) AS revenu_total

    FROM course
  `);

  const [evaluationRows] = await pool.execute(`
    SELECT
      COUNT(*) AS total_evaluations,
      COALESCE(AVG(note), 0) AS moyenne_notes
    FROM evaluation
  `);

  return {
    utilisateurs: userRows[0],
    conducteurs: driverRows[0],
    clients: clientRows[0],
    motos: motoRows[0],
    courses: rideRows[0],
    evaluations: evaluationRows[0]
  };
}

// ==========================================
// 8. EXPORTER LES FONCTIONS
// ==========================================

module.exports = {
  getAllUsers,
  getUserById,
  updateUserStatus,
  getAllDrivers,
  getAllRides,
  getAllEvaluations,
  getDashboardStatistics
};
