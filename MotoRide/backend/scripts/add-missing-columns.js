#!/usr/bin/env node
require("dotenv").config();
const mysql = require("mysql2/promise");

async function addColumns() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || "localhost",
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME || "moto_ride"
    });

    console.log("✅ Connexion établie\n");

    // Ajouter duree_reelle_min
    console.log("Ajout de duree_reelle_min...");
    try {
      await connection.execute(
        "ALTER TABLE course ADD COLUMN duree_reelle_min INT DEFAULT NULL AFTER duree_estimee_min"
      );
      console.log("✅ duree_reelle_min ajoutée\n");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("ℹ️  duree_reelle_min existe déjà\n");
      } else {
        throw e;
      }
    }

    // Ajouter tarif_final
    console.log("Ajout de tarif_final...");
    try {
      await connection.execute(
        "ALTER TABLE course ADD COLUMN tarif_final DECIMAL(10, 2) DEFAULT NULL AFTER tarif_estime"
      );
      console.log("✅ tarif_final ajoutée\n");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("ℹ️  tarif_final existe déjà\n");
      } else {
        throw e;
      }
    }

    // Ajouter latitude_conducteur et longitude_conducteur
    console.log("Ajout de latitude_conducteur...");
    try {
      await connection.execute(
        "ALTER TABLE course ADD COLUMN latitude_conducteur DECIMAL(10, 8) DEFAULT NULL AFTER tarif_final"
      );
      console.log("✅ latitude_conducteur ajoutée\n");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("ℹ️  latitude_conducteur existe déjà\n");
      } else {
        throw e;
      }
    }

    console.log("Ajout de longitude_conducteur...");
    try {
      await connection.execute(
        "ALTER TABLE course ADD COLUMN longitude_conducteur DECIMAL(11, 8) DEFAULT NULL AFTER latitude_conducteur"
      );
      console.log("✅ longitude_conducteur ajoutée\n");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("ℹ️  longitude_conducteur existe déjà\n");
      } else {
        throw e;
      }
    }

    console.log("Ajout de position_conducteur_at...");
    try {
      await connection.execute(
        "ALTER TABLE course ADD COLUMN position_conducteur_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP AFTER longitude_conducteur"
      );
      console.log("✅ position_conducteur_at ajoutée\n");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("ℹ️  position_conducteur_at existe déjà\n");
      } else {
        throw e;
      }
    }

    // Vérifier
    const [columns] = await connection.execute(`
      SELECT COLUMN_NAME, COLUMN_TYPE 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'course' 
      AND TABLE_SCHEMA = DATABASE()
      ORDER BY ORDINAL_POSITION
    `);

    console.log("📋 Colonnes de la table course:");
    columns.forEach(col => {
      console.log(`   - ${col.COLUMN_NAME}: ${col.COLUMN_TYPE}`);
    });

    console.log("\n✅ Toutes les colonnes manquantes ont été ajoutées!");

  } catch (error) {
    console.error("❌ Erreur:", error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

addColumns();
