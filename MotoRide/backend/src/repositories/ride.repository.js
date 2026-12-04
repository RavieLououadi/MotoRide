
const pool = require("../config/database");

// 1. VÉRIFIER L'EXISTENCE D'UN CLIENT
async function clientExists(clientId) {
  const [rows] = await pool.execute(
    `SELECT id_client FROM client WHERE id_client = ?`,
    [clientId]
  );

  return rows.length > 0;
}

// 2. VÉRIFIER L'EXISTENCE D'UN CONDUCTEUR
async function driverExists(driverId) {
  const [rows] = await pool.execute(
    `SELECT id_conducteur FROM conducteur WHERE id_conducteur = ?`,
    [driverId]
  );

  return rows.length > 0;
}

// 3. RECHERCHER LES POSITIONS EXISTANTES
async function findPositionsByIds(positionIds) {
  const [rows] = await pool.execute(
    `SELECT id_position, adresse, latitude, longitude
     FROM pos
     WHERE id_position IN (?, ?)`,
    [positionIds[0], positionIds[1]]
  );

  return rows;
}

// 4. CRÉER UNE COURSE AVEC DES POSITIONS EXISTANTES
async function createRide(data) {
  const {
    id_client,
    id_position_depart,
    id_position_destination
  } = data;

  const [result] = await pool.execute(
    `INSERT INTO course (
       id_client, id_position_depart, id_position_destination, statut
     ) VALUES (?, ?, ?, 'DEMANDEE')`,
    [id_client, id_position_depart, id_position_destination]
  );

  return {
    id_course: result.insertId,
    id_client,
    id_position_depart,
    id_position_destination,
    statut: "DEMANDEE"
  };
}

// 5. CRÉER UNE COURSE AVEC DE NOUVELLES POSITIONS
async function createRideWithPositions(data) {
  const { id_client, depart, destination } = data;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [departResult] = await connection.execute(
      `INSERT INTO pos (adresse, latitude, longitude)
       VALUES (?, ?, ?)`,
      [depart.adresse, depart.latitude, depart.longitude]
    );

    const id_position_depart = departResult.insertId;

    const [destinationResult] = await connection.execute(
      `INSERT INTO pos (adresse, latitude, longitude)
       VALUES (?, ?, ?)`,
      [destination.adresse, destination.latitude, destination.longitude]
    );

    const id_position_destination = destinationResult.insertId;

    const estimate = data.estimate || {};

    const [rideResult] = await connection.execute(
      `INSERT INTO course (
         id_client, id_position_depart, id_position_destination, statut,
         distance_km, duree_estimee_min, tarif_estime
       ) VALUES (?, ?, ?, 'DEMANDEE', ?, ?, ?)`,
      [
        id_client,
        id_position_depart,
        id_position_destination,
        estimate.distance_km ?? null,
        estimate.duree_estimee_min ?? null,
        estimate.tarif_estime ?? null
      ]
    );

    await connection.commit();

    return {
      id_course: rideResult.insertId,
      id_client,
      id_position_depart,
      id_position_destination,
      adresse_depart: depart.adresse,
      adresse_destination: destination.adresse,
      distance_km: estimate.distance_km ?? null,
      duree_estimee_min: estimate.duree_estimee_min ?? null,
      tarif_estime: estimate.tarif_estime ?? null,
      statut: "DEMANDEE"
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// 6. RÉCUPÉRER L'HISTORIQUE DES COURSES CLIENT
async function getRideHistory(clientId) {
  const [rows] = await pool.execute(
    `SELECT c.*,
            depart.adresse AS adresse_depart,
            destination.adresse AS adresse_destination,
            depart.latitude AS latitude_depart,
            depart.longitude AS longitude_depart,
            destination.latitude AS latitude_destination,
            destination.longitude AS longitude_destination
     FROM course c
     INNER JOIN pos depart
       ON c.id_position_depart = depart.id_position
     INNER JOIN pos destination
       ON c.id_position_destination = destination.id_position
     WHERE c.id_client = ?
     ORDER BY c.id_course DESC`,
    [clientId]
  );

  return rows;
}

// 7. RÉCUPÉRER LES DÉTAILS D'UNE COURSE
async function getRideDetails(rideId, clientId) {
  const [rows] = await pool.execute(
    `SELECT c.*,
            depart.adresse AS adresse_depart,
            destination.adresse AS adresse_destination,
            depart.latitude AS latitude_depart,
            depart.longitude AS longitude_depart,
            destination.latitude AS latitude_destination,
            destination.longitude AS longitude_destination,
            u.nom AS conducteur_nom,
            u.prenom AS conducteur_prenom,
            u.telephone AS conducteur_telephone,
            m.marque AS moto_marque,
            m.modele AS moto_modele,
            m.immatriculation AS moto_immatriculation,
            m.couleur AS moto_couleur
     FROM course c
     INNER JOIN pos depart
       ON c.id_position_depart = depart.id_position
     INNER JOIN pos destination
       ON c.id_position_destination = destination.id_position
     LEFT JOIN conducteur co
       ON c.id_conducteur = co.id_conducteur
     LEFT JOIN utilisateur u
       ON co.id_conducteur = u.id_utilisateur
     LEFT JOIN moto m
       ON c.id_moto = m.id_moto
     WHERE c.id_course = ? AND c.id_client = ?`,
    [rideId, clientId]
  );

  return rows[0] || null;
}

// 7b. RÉCUPÉRER LES DÉTAILS D'UNE COURSE POUR LE CONDUCTEUR
async function getRideDetailsForDriver(rideId, driverId) {
  const [rows] = await pool.execute(
    `SELECT c.*,
            depart.adresse AS adresse_depart,
            destination.adresse AS adresse_destination,
            depart.latitude AS latitude_depart,
            depart.longitude AS longitude_depart,
            destination.latitude AS latitude_destination,
            destination.longitude AS longitude_destination,
            u.nom AS client_nom,
            u.prenom AS client_prenom,
            u.telephone AS client_telephone,
            m.marque AS moto_marque,
            m.modele AS moto_modele,
            m.immatriculation AS moto_immatriculation,
            m.couleur AS moto_couleur
     FROM course c
     INNER JOIN pos depart
       ON c.id_position_depart = depart.id_position
     INNER JOIN pos destination
       ON c.id_position_destination = destination.id_position
     INNER JOIN client cl
       ON c.id_client = cl.id_client
     INNER JOIN utilisateur u
       ON cl.id_client = u.id_utilisateur
     LEFT JOIN moto m
       ON c.id_moto = m.id_moto
     WHERE c.id_course = ? AND c.id_conducteur = ?`,
    [rideId, driverId]
  );

  const row = rows[0];
  if (!row) return null;
  
  // Convert DECIMAL strings to numbers
  row.distance_km = Number(row.distance_km);
  row.duree_estimee_min = Number(row.duree_estimee_min);
  row.tarif_estime = Number(row.tarif_estime);
  if (row.tarif_final !== null) {
    row.tarif_final = Number(row.tarif_final);
  }
  
  return row;
}

// 8. RÉCUPÉRER LES COURSES DISPONIBLES
async function getAvailableRides() {
  const [rows] = await pool.execute(
    `SELECT c.id_course, c.id_client, c.date_demande,
            c.distance_km, c.duree_estimee_min, c.tarif_estime, c.statut,
            depart.adresse AS adresse_depart,
            destination.adresse AS adresse_destination,
            depart.latitude AS latitude_depart,
            depart.longitude AS longitude_depart,
            destination.latitude AS latitude_destination,
            destination.longitude AS longitude_destination,
            u.nom AS client_nom,
            u.prenom AS client_prenom
     FROM course c
     INNER JOIN pos depart
       ON c.id_position_depart = depart.id_position
     INNER JOIN pos destination
       ON c.id_position_destination = destination.id_position
     INNER JOIN client cl
       ON c.id_client = cl.id_client
     INNER JOIN utilisateur u
       ON cl.id_client = u.id_utilisateur
     WHERE c.statut = 'DEMANDEE'
       AND c.id_conducteur IS NULL
     ORDER BY c.date_demande ASC`
  );

  return rows;
}

// 9. RÉCUPÉRER LES COURSES ACTUELLES DU CONDUCTEUR
async function getDriverRides(driverId) {
  const [rows] = await pool.execute(
    `SELECT c.id_course,
            depart.latitude AS latitude_depart,
            depart.longitude AS longitude_depart,
            destination.latitude AS latitude_destination,
            destination.longitude AS longitude_destination,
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
            u.nom AS client_nom,
            u.prenom AS client_prenom,
            u.telephone AS client_telephone
     FROM course c
     INNER JOIN pos depart
       ON c.id_position_depart = depart.id_position
     INNER JOIN pos destination
       ON c.id_position_destination = destination.id_position
     INNER JOIN client cl
       ON c.id_client = cl.id_client
     INNER JOIN utilisateur u
       ON cl.id_client = u.id_utilisateur
     WHERE c.id_conducteur = ?
       AND c.statut IN ('ACCEPTEE', 'EN_COURS')
     ORDER BY c.date_demande DESC`,
    [driverId]
  );

  return rows;
}

// 10. RÉCUPÉRER L'HISTORIQUE DES COURSES DU CONDUCTEUR
async function getDriverRideHistory(driverId) {
  const [rows] = await pool.execute(
    `SELECT c.id_course,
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
            u.nom AS client_nom,
            u.prenom AS client_prenom,
            u.telephone AS client_telephone
     FROM course c
     INNER JOIN pos depart
       ON c.id_position_depart = depart.id_position
     INNER JOIN pos destination
       ON c.id_position_destination = destination.id_position
     INNER JOIN client cl
       ON c.id_client = cl.id_client
     INNER JOIN utilisateur u
       ON cl.id_client = u.id_utilisateur
     WHERE c.id_conducteur = ?
       AND c.statut IN ('TERMINEE', 'ANNULEE')
     ORDER BY c.date_demande DESC`,
    [driverId]
  );

  return rows;
}

// 11. ACCEPTER UNE COURSE
async function acceptRide(rideId, driverId, databasePool = pool) {
  const connection = await databasePool.getConnection();
  try {
    await connection.beginTransaction();
    const [drivers] = await connection.execute(
      `SELECT id_conducteur
       FROM conducteur
       WHERE id_conducteur = ?
       FOR UPDATE`,
      [driverId]
    );
    if (!drivers.length) {
      const error = new Error("CONDUCTEUR_NOT_FOUND");
      error.code = "CONDUCTEUR_NOT_FOUND";
      throw error;
    }

    const [activeRides] = await connection.execute(
      `SELECT id_course
       FROM course
       WHERE id_conducteur = ?
         AND statut IN ('ACCEPTEE', 'EN_COURS')
       LIMIT 1
       FOR UPDATE`,
      [driverId]
    );
    if (activeRides.length) {
      const error = new Error("ACTIVE_RIDE_EXISTS");
      error.code = "ACTIVE_RIDE_EXISTS";
      throw error;
    }

    const [motos] = await connection.execute(
      `SELECT id_moto
       FROM moto
       WHERE id_conducteur = ? AND statut_validation = 'VALIDEE'
       ORDER BY date_validation DESC, id_moto DESC
       LIMIT 1
       FOR UPDATE`,
      [driverId]
    );
    if (!motos.length) {
      const error = new Error("NO_APPROVED_MOTO");
      error.code = "NO_APPROVED_MOTO";
      throw error;
    }

    const [result] = await connection.execute(
      `UPDATE course
       SET id_conducteur = ?, id_moto = ?, statut = 'ACCEPTEE'
       WHERE id_course = ?
         AND statut = 'DEMANDEE'
         AND id_conducteur IS NULL`,
      [driverId, motos[0].id_moto, rideId]
    );
    if (result.affectedRows !== 1) {
      await connection.rollback();
      return false;
    }
    await connection.commit();
    return { id_moto: motos[0].id_moto };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// 12. REFUSER UNE COURSE PAR LE CONDUCTEUR
async function refuseRide(rideId, driverId) {
  const [result] = await pool.execute(
    `UPDATE course
     SET id_conducteur = NULL,
         id_moto = NULL,
         statut = 'DEMANDEE'
     WHERE id_course = ?
       AND id_conducteur = ?
       AND statut = 'ACCEPTEE'`,
    [rideId, driverId]
  );

  return result.affectedRows > 0;
}

// 13. DÉMARRER UNE COURSE
async function startRide(rideId, driverId) {
  const [result] = await pool.execute(
    `UPDATE course
     SET statut = 'EN_COURS',
         date_debut = CURRENT_TIMESTAMP
     WHERE id_course = ?
       AND id_conducteur = ?
       AND statut = 'ACCEPTEE'`,
    [rideId, driverId]
  );

  return result.affectedRows > 0;
}

// 14. TERMINER UNE COURSE
async function finishRide(rideId, driverId) {
  const [result] = await pool.execute(
    `UPDATE course
     SET statut = 'TERMINEE',
         date_fin = CURRENT_TIMESTAMP,
         duree_reelle_min = GREATEST(
           1,
           CEIL(TIMESTAMPDIFF(SECOND, date_debut, CURRENT_TIMESTAMP) / 60)
         ),
         tarif_final = COALESCE(tarif_final, tarif_estime)
     WHERE id_course = ?
       AND id_conducteur = ?
       AND statut = 'EN_COURS'
       AND date_debut IS NOT NULL`,
    [rideId, driverId]
  );

  return result.affectedRows > 0;
}

// 14 bis. METTRE À JOUR LA POSITION DU CONDUCTEUR
async function updateDriverPosition(rideId, driverId, latitude, longitude) {
  const [result] = await pool.execute(
    `UPDATE course
     SET latitude_conducteur = ?,
         longitude_conducteur = ?,
         position_conducteur_at = CURRENT_TIMESTAMP
     WHERE id_course = ?
       AND id_conducteur = ?
       AND statut IN ('ACCEPTEE', 'EN_COURS')`,
    [latitude, longitude, rideId, driverId]
  );

  return result.affectedRows > 0;
}

// 15. ANNULER UNE COURSE PAR LE CLIENT
async function cancelRide(rideId, clientId) {
  const [result] = await pool.execute(
    `UPDATE course
     SET statut = 'ANNULEE'
     WHERE id_course = ?
       AND id_client = ?
       AND statut IN ('DEMANDEE', 'ACCEPTEE')`,
    [rideId, clientId]
  );

  return result.affectedRows > 0;
}

// 16. RECHERCHER UNE COURSE POUR ÉVALUATION
async function findRideForEvaluation(rideId, clientId) {
  const [rows] = await pool.execute(
    `SELECT id_course, id_client, id_conducteur, statut
     FROM course
     WHERE id_course = ? AND id_client = ?`,
    [rideId, clientId]
  );

  return rows[0] || null;
}

// 17. VÉRIFIER SI UNE COURSE A DÉJÀ ÉTÉ ÉVALUÉE
async function evaluationExists(rideId) {
  const [rows] = await pool.execute(
    `SELECT id_evaluation
     FROM evaluation
     WHERE id_course = ?`,
    [rideId]
  );

  return rows.length > 0;
}

// 18. ENREGISTRER UNE ÉVALUATION
async function createEvaluation(data) {
  const {
    note,
    commentaire,
    id_conducteur,
    id_course,
    id_client
  } = data;

  const [result] = await pool.execute(
    `INSERT INTO evaluation (
       note, commentaire, id_conducteur, id_course, id_client
     ) VALUES (?, ?, ?, ?, ?)`,
    [note, commentaire || null, id_conducteur, id_course, id_client]
  );

  return {
    id_evaluation: result.insertId,
    note,
    commentaire: commentaire || null,
    id_conducteur,
    id_course,
    id_client
  };
}

// 19. RÉCUPÉRER LES ÉVALUATIONS REÇUES PAR LE CONDUCTEUR
async function getDriverEvaluations(driverId) {
  const [rows] = await pool.execute(
    `SELECT e.id_evaluation,
            e.note,
            e.commentaire,
            e.id_course,
            e.id_client,
            u.nom AS client_nom,
            u.prenom AS client_prenom,
            c.date_fin
     FROM evaluation e
     INNER JOIN client cl
       ON e.id_client = cl.id_client
     INNER JOIN utilisateur u
       ON cl.id_client = u.id_utilisateur
     INNER JOIN course c
       ON e.id_course = c.id_course
     WHERE e.id_conducteur = ?
     ORDER BY e.id_evaluation DESC`,
    [driverId]
  );

  return rows;
}

// 20. RÉCUPÉRER LES REVENUS ET STATISTIQUES DU CONDUCTEUR
async function getDriverStatistics(driverId) {
  // Statistiques générales
  const [summaryRows] = await pool.execute(
    `SELECT
       COUNT(CASE WHEN statut = 'TERMINEE' THEN 1 END)
         AS nombre_courses_terminees,

       COUNT(CASE WHEN statut = 'ANNULEE' THEN 1 END)
         AS nombre_courses_annulees,

       COALESCE(
         SUM(
           CASE
             WHEN statut = 'TERMINEE'
             THEN COALESCE(tarif_final, tarif_estime, 0)
             ELSE 0
           END
         ),
         0
       ) AS revenu_total,

       COALESCE(
         AVG(
           CASE
             WHEN statut = 'TERMINEE'
             THEN COALESCE(tarif_final, tarif_estime, 0)
             ELSE NULL
           END
         ),
         0
       ) AS revenu_moyen

     FROM course
     WHERE id_conducteur = ?`,
    [driverId]
  );

  // Revenus regroupés par mois
  const [monthlyRows] = await pool.execute(
    `SELECT
       DATE_FORMAT(date_fin, '%Y-%m') AS mois,

       COUNT(*) AS nombre_courses,

       SUM(COALESCE(tarif_final, tarif_estime, 0))
         AS revenu

     FROM course
     WHERE id_conducteur = ?
       AND statut = 'TERMINEE'
       AND date_fin IS NOT NULL

     GROUP BY DATE_FORMAT(date_fin, '%Y-%m')
     ORDER BY mois DESC`,
    [driverId]
  );

  return {
    summary: summaryRows[0],
    monthly: monthlyRows
  };
}

// 21. EXPORTER LES FONCTIONS
module.exports = {
  clientExists,
  driverExists,
  findPositionsByIds,
  createRide,
  createRideWithPositions,
  getRideHistory,
  getRideDetails,
  getRideDetailsForDriver,
  getAvailableRides,
  getDriverRides,
  getDriverRideHistory,
  acceptRide,
  refuseRide,
  startRide,
  finishRide,
  updateDriverPosition,
  cancelRide,
  findRideForEvaluation,
  evaluationExists,
  createEvaluation,
  getDriverEvaluations,
  getDriverStatistics
};
