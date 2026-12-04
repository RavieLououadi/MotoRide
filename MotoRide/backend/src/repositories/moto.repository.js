
const pool = require("../config/database");

// ==========================================
// 1. FONCTIONS CONDUCTEUR
// ==========================================

// Vérifier si le conducteur possède déjà une demande en attente
async function hasPendingMotoRequest(driverId) {
  const [rows] = await pool.execute(
    `SELECT id_demande_moto
     FROM demande_moto
     WHERE id_conducteur = ?
       AND statut = 'EN_ATTENTE'
     LIMIT 1`,
    [driverId]
  );

  return rows.length > 0;
}

// Enregistrer une demande de validation de moto
async function createMotoRequest(driverId, carteGrisePath, permisPath, assurancePath) {
  const connection = await pool.getConnection();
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

    const [pending] = await connection.execute(
      `SELECT id_demande_moto
       FROM demande_moto
       WHERE id_conducteur = ? AND statut = 'EN_ATTENTE'
       LIMIT 1`,
      [driverId]
    );
    if (pending.length) {
      const error = new Error("MOTO_REQUEST_PENDING");
      error.code = "MOTO_REQUEST_PENDING";
      throw error;
    }

    const [result] = await connection.execute(
      `INSERT INTO demande_moto (
        id_conducteur, chemin_carte_grise, chemin_permis, chemin_assurance, statut
      ) VALUES (?, ?, ?, ?, 'EN_ATTENTE')`,
      [driverId, carteGrisePath, permisPath, assurancePath]
    );
    await connection.commit();
    return {
      id_demande_moto: result.insertId,
      id_conducteur: driverId,
      statut: "EN_ATTENTE"
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// Récupérer les demandes d'un conducteur
async function getDriverMotoRequests(driverId) {
  const [rows] = await pool.execute(
    `SELECT
      id_demande_moto,
      statut,
      motif_refus,
      date_soumission,
      date_traitement
    FROM demande_moto
    WHERE id_conducteur = ?
    ORDER BY date_soumission DESC`,
    [driverId]
  );

  return rows;
}

// Récupérer les motos validées d'un conducteur
async function getDriverValidatedMotos(driverId) {
  const [rows] = await pool.execute(
    `SELECT
      id_moto,
      marque,
      modele,
      immatriculation,
      annee,
      couleur,
      statut_validation,
      date_validation
    FROM moto
    WHERE id_conducteur = ?
      AND statut_validation = 'VALIDEE'
    ORDER BY date_validation DESC`,
    [driverId]
  );

  return rows;
}

// ==========================================
// 2. FONCTIONS ADMINISTRATEUR
// ==========================================

// Récupérer toutes les demandes de validation
async function getAdminMotoRequests() {
  const [rows] = await pool.execute(
    `SELECT
      d.id_demande_moto,
      d.id_conducteur,
      d.chemin_carte_grise,
      d.chemin_permis,
      d.chemin_assurance,
      d.statut,
      d.motif_refus,
      d.date_soumission,
      d.date_traitement,
      u.nom AS conducteur_nom,
      u.prenom AS conducteur_prenom,
      u.email AS conducteur_email,
      c.numero_permis AS conducteur_numero_permis
    FROM demande_moto d
    INNER JOIN conducteur c
      ON c.id_conducteur = d.id_conducteur
    INNER JOIN utilisateur u
      ON u.id_utilisateur = c.id_conducteur
    ORDER BY d.date_soumission DESC`
  );

  return rows;
}

// Récupérer une demande précise
async function getMotoRequestById(requestId) {
  const [rows] = await pool.execute(
    `SELECT
      d.id_demande_moto,
      d.id_conducteur,
      d.chemin_carte_grise,
      d.chemin_permis,
      d.chemin_assurance,
      d.statut,
      d.motif_refus,
      d.date_soumission,
      d.date_traitement,
      u.nom AS conducteur_nom,
      u.prenom AS conducteur_prenom,
      u.email AS conducteur_email,
      c.numero_permis AS conducteur_numero_permis
    FROM demande_moto d
    INNER JOIN conducteur c
      ON c.id_conducteur = d.id_conducteur
    INNER JOIN utilisateur u
      ON u.id_utilisateur = c.id_conducteur
    WHERE d.id_demande_moto = ?
    LIMIT 1`,
    [requestId]
  );

  return rows[0] || null;
}

// ==========================================
// 3. VALIDER UNE DEMANDE ET ENREGISTRER LA MOTO
// ==========================================

async function validateMotoRequest(requestId, motoData) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [requests] = await connection.execute(
      `SELECT id_demande_moto, id_conducteur, statut
       FROM demande_moto
       WHERE id_demande_moto = ?
       FOR UPDATE`,
      [requestId]
    );

    if (requests.length === 0) {
      throw new Error("Demande de moto introuvable.");
    }

    const request = requests[0];

    if (request.statut !== "EN_ATTENTE") {
      throw new Error("Cette demande a déjà été traitée.");
    }

    const [motoResult] = await connection.execute(
      `INSERT INTO moto (
        marque,
        modele,
        immatriculation,
        annee,
        couleur,
        id_conducteur,
        statut_validation,
        date_soumission,
        date_validation,
        motif_refus
      )
      VALUES (?, ?, ?, ?, ?, ?, 'VALIDEE', NOW(), NOW(), NULL)`,
      [
        motoData.marque,
        motoData.modele,
        motoData.immatriculation,
        motoData.annee,
        motoData.couleur,
        request.id_conducteur
      ]
    );

    const [updateResult] = await connection.execute(
      `UPDATE demande_moto
       SET statut = 'VALIDEE',
           motif_refus = NULL,
           date_traitement = CURRENT_TIMESTAMP,
           verification_documentaire = ?,
           verifie_par = ?,
           verifie_at = CURRENT_TIMESTAMP
       WHERE id_demande_moto = ?
         AND statut = 'EN_ATTENTE'`,
      [
        JSON.stringify(motoData.verification_documentaire),
        motoData.verifie_par,
        requestId
      ]
    );

    if (updateResult.affectedRows !== 1) {
      throw new Error("Impossible de valider cette demande.");
    }

    await connection.commit();

    return {
      id_moto: motoResult.insertId,
      id_demande_moto: Number(requestId),
      id_conducteur: request.id_conducteur,
      statut: "VALIDEE"
    };

  } catch (error) {
    await connection.rollback();
    throw error;

  } finally {
    connection.release();
  }
}

// ==========================================
// 4. REFUSER UNE DEMANDE
// ==========================================

async function refuseMotoRequest(requestId, reason) {
  const [result] = await pool.execute(
    `UPDATE demande_moto
     SET statut = 'REFUSEE',
         motif_refus = ?,
         date_traitement = CURRENT_TIMESTAMP
     WHERE id_demande_moto = ?
       AND statut = 'EN_ATTENTE'`,
    [reason, requestId]
  );

  return result.affectedRows > 0;
}

// ==========================================
// 5. EXPORTER LES FONCTIONS
// ==========================================

module.exports = {
  hasPendingMotoRequest,
  createMotoRequest,
  getDriverMotoRequests,
  getDriverValidatedMotos,
  getAdminMotoRequests,
  getMotoRequestById,
  validateMotoRequest,
  refuseMotoRequest
};
