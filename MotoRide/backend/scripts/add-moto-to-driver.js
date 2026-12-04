#!/usr/bin/env node
/**
 * Script pour ajouter une moto validée au conducteur de test
 */

const mysql = require("mysql2/promise");

async function addMotoToDriver() {
  let connection;
  
  try {
    // Connexion à la base de données
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || "localhost",
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME || "moto_ride"
    });

    console.log("✅ Connexion à la base de données réussie");

    // ID du conducteur de test
    const driverId = 56;

    // Données de la moto
    const motoData = {
      marque: "Yamaha",
      modele: "MT-07",
      immatriculation: "AA-001-ZZ",
      annee: 2023,
      couleur: "Noir"
    };

    // Vérifier si une moto existe déjà pour ce conducteur
    const [existingMotos] = await connection.execute(
      "SELECT id_moto FROM moto WHERE id_conducteur = ?",
      [driverId]
    );

    if (existingMotos.length > 0) {
      console.log("⚠️  Une moto existe déjà pour ce conducteur (ID: " + existingMotos[0].id_moto + ")");
      return;
    }

    // Insérer la moto
    const [motoResult] = await connection.execute(
      `INSERT INTO moto 
       (id_conducteur, marque, modele, immatriculation, annee, couleur, statut_validation, date_soumission, date_validation)
       VALUES (?, ?, ?, ?, ?, ?, 'VALIDEE', NOW(), NOW())`,
      [
        driverId,
        motoData.marque,
        motoData.modele,
        motoData.immatriculation,
        motoData.annee,
        motoData.couleur
      ]
    );

    console.log("✅ Moto ajoutée avec succès!");
    console.log("🆔 ID Moto: " + motoResult.insertId);
    console.log("🚗 Détails:");
    console.log(`   - Marque: ${motoData.marque}`);
    console.log(`   - Modèle: ${motoData.modele}`);
    console.log(`   - Immatriculation: ${motoData.immatriculation}`);
    console.log(`   - Année: ${motoData.annee}`);
    console.log(`   - Couleur: ${motoData.couleur}`);
    console.log(`   - Validée: OUI`);
    
    // Vérifier l'insertion
    const [insertedMoto] = await connection.execute(
      `SELECT * FROM moto WHERE id_moto = ?`,
      [motoResult.insertId]
    );

    console.log("\n📋 Moto insérée:");
    console.log(insertedMoto[0]);

  } catch (error) {
    console.error("❌ Erreur:", error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log("\n✅ Connexion fermée");
    }
  }
}

// Charger les variables d'environnement
require("dotenv").config();

// Exécuter le script
addMotoToDriver();
