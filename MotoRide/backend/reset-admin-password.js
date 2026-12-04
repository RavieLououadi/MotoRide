
const bcrypt = require("bcrypt");
const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question("Entre le nouveau mot de passe administrateur : ", async (password) => {
  try {
    if (password.length < 12) {
      console.log("Le mot de passe doit contenir au moins 12 caractères.");
      rl.close();
      return;
    }

    const hash = await bcrypt.hash(password, 10);

    console.log("\nVoici le hash à enregistrer dans MySQL :");
    console.log(hash);
  } catch (error) {
    console.error("Erreur :", error.message);
  } finally {
    rl.close();
  }
});

