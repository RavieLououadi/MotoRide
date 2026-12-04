/**
 * Script de diagnostique de la base de données
 */

require('dotenv').config();
const pool = require('./src/config/database');

async function diagDB() {
  let connection;
  try {
    connection = await pool.getConnection();

    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║  Diagnostique de la base de données                         ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');

    // Structure de la table utilisateur
    const [userColumns] = await connection.query(`
      SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_KEY
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_NAME = 'utilisateur'
      AND TABLE_SCHEMA = DATABASE()
      ORDER BY ORDINAL_POSITION
    `);

    console.log('📋 Structure de la table utilisateur:\n');
    for (const col of userColumns) {
      const nullable = col.IS_NULLABLE === 'YES' ? '(nullable)' : '(not null)';
      const key = col.COLUMN_KEY ? `[${col.COLUMN_KEY}]` : '';
      console.log(`   ${col.COLUMN_NAME}: ${col.COLUMN_TYPE} ${nullable} ${key}`);
    }

    // Compter les utilisateurs
    console.log('\n📊 Nombre d\'utilisateurs:');
    const [userCount] = await connection.query('SELECT COUNT(*) as count FROM utilisateur');
    console.log(`   ${userCount[0].count} utilisateurs\n`);

    // Afficher quelques utilisateurs existants
    console.log('👥 Premiers utilisateurs:');
    const [users] = await connection.query(
      'SELECT id_utilisateur, email, nom, prenom FROM utilisateur LIMIT 3'
    );
    for (const user of users) {
      console.log(`   ID ${user.id_utilisateur}: ${user.email} (${user.nom} ${user.prenom})`);
    }

    // Vérifier la table moto
    console.log('\n📋 Structure de la table moto:\n');
    const [motoColumns] = await connection.query(`
      SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_KEY
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_NAME = 'moto'
      AND TABLE_SCHEMA = DATABASE()
      ORDER BY ORDINAL_POSITION
    `);

    for (const col of motoColumns) {
      const nullable = col.IS_NULLABLE === 'YES' ? '(nullable)' : '(not null)';
      const key = col.COLUMN_KEY ? `[${col.COLUMN_KEY}]` : '';
      console.log(`   ${col.COLUMN_NAME}: ${col.COLUMN_TYPE} ${nullable} ${key}`);
    }

    // Compter les motos
    console.log('\n📊 Nombre de motos:');
    const [motoCount] = await connection.query('SELECT COUNT(*) as count FROM moto');
    console.log(`   ${motoCount[0].count} motos\n`);

    // Afficher les motos
    console.log('🏍️  Motos:');
    const [motos] = await connection.query(
      'SELECT id_moto, id_conducteur, marque, modele, statut FROM moto LIMIT 5'
    );
    if (motos.length === 0) {
      console.log('   Aucune moto trouvée');
    } else {
      for (const moto of motos) {
        console.log(`   ID ${moto.id_moto} (Conducteur ${moto.id_conducteur}): ${moto.marque} ${moto.modele} [${moto.statut}]`);
      }
    }

  } catch (error) {
    console.error('\n✗ Erreur:', error.message);
  } finally {
    if (connection) {
      connection.release();
    }
    pool.end();
  }
}

diagDB();
