#!/usr/bin/env node
require("dotenv").config();
const mysql = require("mysql2/promise");

async function cleanupRides() {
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

    // Voir les courses du conducteur 56
    console.log("Courses du conducteur 56:");
    const [rides] = await connection.execute(
      `SELECT id_course, statut, date_demande FROM course 
       WHERE id_conducteur = 56
       ORDER BY id_course DESC`
    );
    
    rides.forEach(r => {
      console.log(`  - Course #${r.id_course}: ${r.statut} (${r.date_demande})`);
    });

    if (rides.length > 0) {
      console.log("\nMarquage des courses comme terminées (TERMINEE)...");
      const [result] = await connection.execute(
        `UPDATE course SET statut = 'TERMINEE', date_fin = NOW()
         WHERE id_conducteur = 56 AND statut IN ('EN_COURS', 'DEMANDEE', 'ACCEPTEE')`
      );
      console.log(`✅ ${result.affectedRows} course(s) terminée(s)\n`);
    }

  } catch (error) {
    console.error("❌ Erreur:", error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

cleanupRides();
