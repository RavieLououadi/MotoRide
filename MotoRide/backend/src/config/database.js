const mysql = require("mysql2/promise");
const fs = require("node:fs");
require("dotenv").config();

const isProduction = process.env.NODE_ENV === "production";
const ssl = isProduction
  ? {
      ca: fs.readFileSync(process.env.DB_SSL_CA, "utf8"),
      rejectUnauthorized: true
    }
  : undefined;

const pool = mysql.createPool({
  host: process.env.DB_HOST || (isProduction ? undefined : "127.0.0.1"),
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

module.exports = pool;
