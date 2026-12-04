require("dotenv").config();
const mysql = require("mysql2/promise");

async function checkRide() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "moto_ride"
  });

  const [rows] = await connection.execute(
    "SELECT id_course, id_client, id_conducteur, statut, date_debut, date_fin, tarif_estime, tarif_final, duree_reelle_min FROM course WHERE id_course = 36"
  );

  console.log("État de la course ID 36:");
  console.log(JSON.stringify(rows[0], null, 2));
  
  await connection.end();
}

checkRide().catch(e => console.error(e.message));
