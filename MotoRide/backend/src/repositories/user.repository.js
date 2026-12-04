
const pool = require("../config/database");

// Rechercher un utilisateur par email
async function findByEmail(email) {
  const [rows] = await pool.execute(
    `SELECT
       id_utilisateur,
       nom,
       prenom,
       email,
       telephone,
       photo_profil,
       mot_passe_hash,
       actif,
       email_verified,
       session_version
     FROM utilisateur
     WHERE email = ?`,
    [email]
  );

  return rows[0] || null;
}

// Rechercher un utilisateur par son identifiant
async function findById(userId) {
  const [rows] = await pool.execute(
    `SELECT
       u.id_utilisateur,
       u.nom,
       u.prenom,
       u.email,
       u.telephone,
       u.photo_profil,
       u.email_verified,
       c.numero_permis,
       c.disponibilite
     FROM utilisateur u
     LEFT JOIN conducteur c
       ON c.id_conducteur = u.id_utilisateur
     WHERE u.id_utilisateur = ?`,
    [userId]
  );

  return rows[0] || null;
}

// Modifier les informations personnelles du profil
async function updateProfile(userId, user) {
  await pool.execute(
    `UPDATE utilisateur
     SET email_verified = IF(email <> ?, FALSE, email_verified),
         session_version = session_version + IF(email <> ?, 1, 0),
         nom = ?,
         prenom = ?,
         email = ?,
         telephone = ?
     WHERE id_utilisateur = ?`,
    [
      user.email,
      user.email,
      user.nom,
      user.prenom,
      user.email,
      user.telephone,
      userId
    ]
  );

  return findById(userId);
}

async function updateProfilePhoto(userId, photoPath) {
  await pool.execute(
    `UPDATE utilisateur
     SET photo_profil = ?
     WHERE id_utilisateur = ?`,
    [photoPath, userId]
  );

  return findById(userId);
}

// Modifier le numéro de permis du conducteur
async function updateDriverLicense(driverId, numeroPermis) {
  const [result] = await pool.execute(
    `UPDATE conducteur
     SET numero_permis = ?
     WHERE id_conducteur = ?`,
    [numeroPermis, driverId]
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return findById(driverId);
}

// Modifier la disponibilité du conducteur
async function updateDriverAvailability(driverId, disponibilite) {
  const [result] = await pool.execute(
    `UPDATE conducteur
     SET disponibilite = ?
     WHERE id_conducteur = ?`,
    [disponibilite, driverId]
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return findById(driverId);
}

// Vérifier si le conducteur possède une course en cours
async function hasActiveRide(driverId) {
  const [rows] = await pool.execute(
    `SELECT id_course
     FROM course
     WHERE id_conducteur = ?
       AND statut = 'EN_COURS'
     LIMIT 1`,
    [driverId]
  );

  return rows.length > 0;
}

// Créer un compte client
async function createClient(user) {
  return createUserWithRole(user, "CLIENT");
}

// Créer un compte conducteur
async function createConducteur(user) {
  return createUserWithRole(user, "CONDUCTEUR");
}

// Créer l'utilisateur et son profil dans une transaction
async function createUserWithRole(user, role, verificationToken) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.execute(
      `INSERT INTO utilisateur
       (nom, prenom, email, telephone,
        mot_passe_hash, date_creation, actif, email_verified)
       VALUES (?, ?, ?, ?, ?, NOW(), TRUE, FALSE)`,
      [
        user.nom,
        user.prenom,
        user.email,
        user.telephone,
        user.passwordHash
      ]
    );

    const userId = result.insertId;

    if (role === "CLIENT") {
      await connection.execute(
        `INSERT INTO client (id_client) VALUES (?)`,
        [userId]
      );
    } else {
      await connection.execute(
        `INSERT INTO conducteur (id_conducteur, numero_permis) VALUES (?, ?)`,
        [userId, user.numero_permis]
      );
    }

    await connection.execute(
      `INSERT INTO account_token
       (id_utilisateur, purpose, token_hash, expires_at)
       VALUES (?, 'EMAIL_VERIFICATION', ?, ?)`,
      [userId, verificationToken.hash, verificationToken.expiresAt]
    );

    await connection.commit();

    return {
      id_utilisateur: userId,
      nom: user.nom,
      prenom: user.prenom,
      email: user.email,
      telephone: user.telephone,
      photo_profil: null,
      role,
      email_verified: false
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function issueAccountToken(userId, purpose, tokenHash, expiresAt) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    await connection.execute(
      `UPDATE account_token
       SET consumed_at = UTC_TIMESTAMP()
       WHERE id_utilisateur = ? AND purpose = ? AND consumed_at IS NULL`,
      [userId, purpose]
    );
    await connection.execute(
      `INSERT INTO account_token
       (id_utilisateur, purpose, token_hash, expires_at)
       VALUES (?, ?, ?, ?)`,
      [userId, purpose, tokenHash, expiresAt]
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function verifyEmailToken(tokenHash) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const [tokens] = await connection.execute(
      `SELECT id_token, id_utilisateur
       FROM account_token
       WHERE token_hash = ?
         AND purpose = 'EMAIL_VERIFICATION'
         AND consumed_at IS NULL
         AND expires_at > UTC_TIMESTAMP()
       FOR UPDATE`,
      [tokenHash]
    );

    if (tokens.length !== 1) {
      await connection.rollback();
      return false;
    }

    await connection.execute(
      `UPDATE account_token
       SET consumed_at = UTC_TIMESTAMP()
       WHERE id_token = ?`,
      [tokens[0].id_token]
    );
    await connection.execute(
      `UPDATE utilisateur SET email_verified = TRUE
       WHERE id_utilisateur = ?`,
      [tokens[0].id_utilisateur]
    );
    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function resetPasswordWithToken(tokenHash, passwordHash) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const [tokens] = await connection.execute(
      `SELECT id_token, id_utilisateur
       FROM account_token
       WHERE token_hash = ?
         AND purpose = 'PASSWORD_RESET'
         AND consumed_at IS NULL
         AND expires_at > UTC_TIMESTAMP()
       FOR UPDATE`,
      [tokenHash]
    );

    if (tokens.length !== 1) {
      await connection.rollback();
      return false;
    }

    await connection.execute(
      `UPDATE utilisateur
       SET mot_passe_hash = ?,
           session_version = session_version + 1
       WHERE id_utilisateur = ?`,
      [passwordHash, tokens[0].id_utilisateur]
    );
    await connection.execute(
      `UPDATE account_token
       SET consumed_at = UTC_TIMESTAMP()
       WHERE id_utilisateur = ?
         AND purpose = 'PASSWORD_RESET'
         AND consumed_at IS NULL`,
      [tokens[0].id_utilisateur]
    );
    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// Retrouver le rôle d'un utilisateur
async function findRoles(userId) {
  const [rows] = await pool.execute(
    `SELECT 'CLIENT' AS role
      FROM client WHERE id_client = ?
      UNION ALL
      SELECT 'CONDUCTEUR' AS role
        FROM conducteur WHERE id_conducteur = ?
      UNION ALL
      SELECT 'ADMIN' AS role
      FROM administrateur WHERE id_admin = ?`,
    [userId, userId, userId]
  );

  return rows.map(row => row.role);
}

async function findAuthenticationState(userId) {
  const [rows] = await pool.execute(
    `SELECT u.actif, u.session_version, account_roles.role
     FROM utilisateur u
     LEFT JOIN (
       SELECT id_client AS id_utilisateur, 'CLIENT' AS role
       FROM client
       UNION ALL
       SELECT id_conducteur AS id_utilisateur, 'CONDUCTEUR' AS role
       FROM conducteur
       UNION ALL
       SELECT id_admin AS id_utilisateur, 'ADMIN' AS role
       FROM administrateur
     ) AS account_roles
       ON account_roles.id_utilisateur = u.id_utilisateur
     WHERE u.id_utilisateur = ?`,
    [userId]
  );

  if (!rows.length) {
    return null;
  }

  return {
    actif: Boolean(rows[0].actif),
    session_version: Number(rows[0].session_version),
    roles: rows.map((row) => row.role).filter(Boolean)
  };
}

module.exports = {
  findByEmail,
  findById,
  updateProfile,
  updateProfilePhoto,
  updateDriverLicense,
  updateDriverAvailability,
  hasActiveRide,
  createClient,
  createConducteur,
  findRoles,
  findAuthenticationState,
  issueAccountToken,
  verifyEmailToken,
  resetPasswordWithToken
};
