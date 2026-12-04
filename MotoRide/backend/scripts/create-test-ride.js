#!/usr/bin/env node
require("dotenv").config();
const mysql = require("mysql2/promise");

async function createTestRide() {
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

    // Positions existantes ou créer des nouvelles
    // Paris: 48.8566, 2.3522
    // La Défense: 48.8963, 2.2937
    
    console.log("Création des positions...");
    
    // Position de départ
    const [departResult] = await connection.execute(
      `INSERT INTO pos (adresse, latitude, longitude)
       VALUES ('Gare de Lyon, Paris', 48.8440, 2.3738)`
    );
    const id_depart = departResult.insertId;
    
    // Position de destination
    const [destResult] = await connection.execute(
      `INSERT INTO pos (adresse, latitude, longitude)
       VALUES ('Aéroport Paris Orly, Paris', 48.7527, 2.4063)`
    );
    const id_destination = destResult.insertId;
    
    console.log(`✅ Position départ: ID ${id_depart}`);
    console.log(`✅ Position destination: ID ${id_destination}\n`);

    // Créer la course
    console.log("Création de la course...");
    const [rideResult] = await connection.execute(
      `INSERT INTO course 
       (id_client, id_position_depart, id_position_destination, statut, 
        date_demande, distance_km, duree_estimee_min, tarif_estime)
       VALUES (?, ?, ?, 'DEMANDEE', NOW(), 14.50, 25, 18.75)`,
      [57, id_depart, id_destination]  // id_client = 57 (test client)
    );
    
    const ride_id = rideResult.insertId;
    console.log(`✅ Course créée: ID ${ride_id}\n`);

    // Récupérer et afficher la course
    const [rides] = await connection.execute(
      `SELECT c.*, 
              pd.adresse AS adresse_depart, pd.latitude AS lat_depart, pd.longitude AS lon_depart,
              pp.adresse AS adresse_destination, pp.latitude AS lat_destination, pp.longitude AS lon_destination,
              u.nom AS client_nom, u.prenom AS client_prenom
       FROM course c
       LEFT JOIN pos pd ON c.id_position_depart = pd.id_position
       LEFT JOIN pos pp ON c.id_position_destination = pp.id_position
       LEFT JOIN utilisateur u ON c.id_client = u.id_utilisateur
       WHERE c.id_course = ?`,
      [ride_id]
    );

    console.log("📋 Course créée:");
    console.log(JSON.stringify(rides[0], null, 2));

  } catch (error) {
    console.error("❌ Erreur:", error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

createTestRide();
