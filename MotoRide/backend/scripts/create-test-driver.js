#!/usr/bin/env node
/**
 * Script de création d'un conducteur de test
 * Crée un utilisateur CONDUCTEUR confirmé dans la base de données
 */

const mysql = require("mysql2/promise");
const bcrypt = require("bcrypt");

async function createTestDriver() {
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

    // Données du conducteur de test
    const testDriver = {
      email: "conductor.test@motoride.com",
      password: "Test@123456",
      nom: "Test",
      prenom: "Conducteur",
      telephone: "+33699999999",
      numero_permis: "AB123456"
    };

    // Hash le mot de passe
    const passwordHash = await bcrypt.hash(testDriver.password, 12);

    // Vérifier si l'utilisateur existe déjà
    const [existingUsers] = await connection.execute(
      "SELECT id_utilisateur FROM utilisateur WHERE email = ?",
      [testDriver.email]
    );

    if (existingUsers.length > 0) {
      console.log("⚠️  Utilisateur déjà existant:", testDriver.email);
      return;
    }

    // Début de transaction
    await connection.beginTransaction();

    // Insérer l'utilisateur
    const [userResult] = await connection.execute(
      `INSERT INTO utilisateur 
       (nom, prenom, email, telephone, mot_passe_hash, date_creation, actif, email_verified)
       VALUES (?, ?, ?, ?, ?, NOW(), TRUE, TRUE)`,
      [
        testDriver.nom,
        testDriver.prenom,
        testDriver.email,
        testDriver.telephone,
        passwordHash
      ]
    );

    const userId = userResult.insertId;

    // Insérer le profil conducteur
    await connection.execute(
      `INSERT INTO conducteur (id_conducteur, numero_permis) 
       VALUES (?, ?)`,
      [userId, testDriver.numero_permis]
    );

    // Commit la transaction
    await connection.commit();

    console.log("✅ Conducteur de test créé avec succès!");
    console.log("📧 Email:", testDriver.email);
    console.log("🔐 Mot de passe:", testDriver.password);
    console.log("🆔 ID utilisateur:", userId);
    
    // Vérifier l'insertion
    const [insertedUser] = await connection.execute(
      `SELECT u.id_utilisateur, u.email, u.nom, u.prenom, u.email_verified, c.numero_permis 
       FROM utilisateur u
       LEFT JOIN conducteur c ON c.id_conducteur = u.id_utilisateur
       WHERE u.id_utilisateur = ?`,
      [userId]
    );

    console.log("\n📋 Utilisateur inséré:");
    console.log(insertedUser[0]);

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
createTestDriver();
