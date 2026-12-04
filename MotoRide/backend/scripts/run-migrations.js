#!/usr/bin/env node
/**
 * Script pour exécuter les migrations SQL
 */

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

async function runMigrations() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || "localhost",
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME || "moto_ride"
    });

    console.log("✅ Connexion à la base de données réussie\n");

    const migrationsDir = path.join(__dirname, "..", "..", "database", "migrations");
    
    if (!fs.existsSync(migrationsDir)) {
      console.log("⚠️  Dossier des migrations non trouvé");
      return;
    }

    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(f => f.endsWith(".sql"))
      .sort();

    console.log(`📋 ${migrationFiles.length} migration(s) trouvée(s)\n`);

    for (const file of migrationFiles) {
      console.log(`▶️  Exécution: ${file}`);
      
      const filePath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(filePath, "utf8");
      
      try {
        // Exécuter chaque requête SQL séparée par ;
        const queries = sql.split(";").filter(q => q.trim());
        
        for (const query of queries) {
          if (query.trim()) {
            await connection.execute(query);
          }
        }
        
        console.log(`✅ ${file} exécutée avec succès\n`);
      } catch (error) {
        console.error(`❌ Erreur lors de l'exécution de ${file}:`);
        console.error(error.message);
        console.error("");
      }
    }

    console.log("✅ Toutes les migrations ont été traitées");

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

// Exécuter les migrations
runMigrations();
