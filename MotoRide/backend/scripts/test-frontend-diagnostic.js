#!/usr/bin/env node

/**
 * Test de diagnostic du frontend MotoRide
 * Ce script teste si le frontend peut se charger et effectuer des requêtes API
 */

const http = require("http");

console.log("🧪 TEST DE DIAGNOSTIC FRONTEND\n");

// 1. Vérifier que Vite est accessible
console.log("1️⃣  Vérification du serveur Vite...");
const vitaRequest = http.get("http://localhost:5174", (res) => {
  if (res.statusCode === 200) {
    console.log(`   ✅ Vite répond (status ${res.statusCode})\n`);
  } else {
    console.log(`   ⚠️  Statut: ${res.statusCode}\n`);
  }
}).on("error", (err) => {
  console.log(`   ❌ Erreur: ${err.message}\n`);
});

// 2. Vérifier que le backend répond
console.log("2️⃣  Vérification du backend...");
const backendRequest = http.get("http://localhost:3000/api/health", (res) => {
  if (res.statusCode === 200) {
    console.log(`   ✅ Backend répond (status ${res.statusCode})\n`);
  } else {
    console.log(`   ⚠️  Statut: ${res.statusCode}\n`);
  }
}).on("error", (err) => {
  console.log(`   ❌ Erreur: ${err.message}\n`);
});

// 3. Détails du diagnostic
setTimeout(() => {
  console.log("📋 INSTRUCTIONS POUR DÉBOGUER:");
  console.log("   1. Ouvrez http://localhost:5174 dans votre navigateur");
  console.log("   2. Ouvrez la console (F12)");
  console.log("   3. Allez à l'onglet 'Console'");
  console.log("   4. Cherchez les erreurs en rouge");
  console.log("   5. Envoyez-moi le contenu des erreurs\n");
  
  console.log("📝 ÉTAPES DE CONNEXION:");
  console.log("   1. Email: conductor.test@motoride.com");
  console.log("   2. Mot de passe: Test@123456");
  console.log("   3. Cliquez sur 'Se connecter'");
  console.log("   4. Vous devriez voir le dashboard du conducteur\n");
  
  console.log("🔧 SI VOUS VOYEZ 'Failed to fetch':");
  console.log("   - Vérifiez que http://localhost:3000/api/health retourne 200");
  console.log("   - Vérifiez les logs du backend");
  console.log("   - Vérifiez l'onglet 'Network' (F12) pour voir les requêtes\n");
}, 2000);
