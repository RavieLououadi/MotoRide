
const userService = require("../services/user.service");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const profilePhotoDirectory = path.resolve(__dirname, "../uploads/profiles");
const profilePhotoUrlPrefix = "/uploads/profiles/";

function detectImageExtension(buffer) {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return ".jpg";
  }

  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    return ".png";
  }

  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return ".webp";
  }

  return null;
}

async function removeStoredProfilePhoto(photoPath) {
  if (typeof photoPath !== "string" || !photoPath.startsWith(profilePhotoUrlPrefix)) {
    return;
  }

  const fileName = photoPath.slice(profilePhotoUrlPrefix.length);

  if (!fileName || path.basename(fileName) !== fileName) {
    return;
  }

  try {
    await fs.promises.unlink(path.join(profilePhotoDirectory, fileName));
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.warn("Impossible de supprimer l'ancienne photo de profil.", error);
    }
  }
}

// Consulter le profil de l'utilisateur connecté
async function getProfile(req, res) {
  try {
    const userId = req.user.id_utilisateur;

    const user = await userService.getProfile(userId);

    return res.status(200).json({
      message: "Profil récupéré avec succès",
      user
    });
  } catch (error) {
    const status = error.status || 500;

    if (status === 500) {
      console.error("Erreur récupération profil :", error);
    }

    return res.status(status).json({
      message: status === 500
        ? "Erreur interne du serveur"
        : error.message
    });
  }
}

// Modifier le profil de l'utilisateur connecté
async function updateProfile(req, res) {
  try {
    const userId = req.user.id_utilisateur;

    const user = await userService.updateProfile(
      userId,
      req.body
    );

    return res.status(200).json({
      message: user.email_verified === false
        ? "Profil modifié. Confirmez votre nouvelle adresse e-mail pour vous reconnecter."
        : "Profil modifié avec succès",
      user
    });
  } catch (error) {
    const status =
      error.code === "ER_DUP_ENTRY"
        ? 409
        : error.status || 500;

    if (status === 500) {
      console.error("Erreur modification profil :", error);
    }

    return res.status(status).json({
      message: status === 500
        ? "Erreur interne du serveur"
        : status === 409 && error.code === "ER_DUP_ENTRY"
          ? "Cette adresse email est déjà utilisée"
          : error.message
    });
  }
}

async function updateProfilePhoto(req, res) {
  let savedFilePath;

  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Sélectionnez une photo de profil."
      });
    }

    const extension = detectImageExtension(req.file.buffer);
    const extensionByMime = {
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/webp": ".webp"
    };

    if (!extension || extensionByMime[req.file.mimetype] !== extension) {
      return res.status(400).json({
        message: "Le contenu de la photo ne correspond pas à un JPG, PNG ou WebP valide."
      });
    }

    const fileName = `${crypto.randomUUID()}${extension}`;
    await fs.promises.mkdir(profilePhotoDirectory, { recursive: true });
    savedFilePath = path.join(profilePhotoDirectory, fileName);
    await fs.promises.writeFile(savedFilePath, req.file.buffer, { flag: "wx" });

    const result = await userService.updateProfilePhoto(
      req.user.id_utilisateur,
      `${profilePhotoUrlPrefix}${fileName}`
    );

    await removeStoredProfilePhoto(result.previousPhoto);

    return res.status(200).json({
      message: "Photo de profil mise à jour avec succès.",
      user: result.user
    });
  } catch (error) {
    if (savedFilePath) {
      try {
        await fs.promises.unlink(savedFilePath);
      } catch (cleanupError) {
        if (cleanupError.code !== "ENOENT") {
          console.warn("Impossible de nettoyer la nouvelle photo de profil.", cleanupError);
        }
      }
    }

    const status = error.status || 500;

    if (status === 500) {
      console.error("Erreur modification photo de profil :", error);
    }

    return res.status(status).json({
      message: status === 500
        ? "Erreur interne du serveur"
        : error.message
    });
  }
}

async function removeProfilePhoto(req, res) {
  try {
    const result = await userService.updateProfilePhoto(
      req.user.id_utilisateur,
      null
    );

    await removeStoredProfilePhoto(result.previousPhoto);

    return res.status(200).json({
      message: "Photo de profil supprimée avec succès.",
      user: result.user
    });
  } catch (error) {
    const status = error.status || 500;

    if (status === 500) {
      console.error("Erreur suppression photo de profil :", error);
    }

    return res.status(status).json({
      message: status === 500
        ? "Erreur interne du serveur"
        : error.message
    });
  }
}

// Modifier le numéro de permis du conducteur
async function updateDriverLicense(req, res) {
  try {
    const userId = req.user.id_utilisateur;

    const user = await userService.updateDriverLicense(
      userId,
      req.body.numero_permis
    );

    return res.status(200).json({
      message: "Numéro de permis modifié avec succès",
      user
    });
  } catch (error) {
    const status =
      error.code === "ER_DUP_ENTRY"
        ? 409
        : error.status || 500;

    if (status === 500) {
      console.error("Erreur modification permis :", error);
    }

    return res.status(status).json({
      message: status === 500
        ? "Erreur interne du serveur"
        : status === 409
          ? "Ce numéro de permis est déjà utilisé"
          : error.message
    });
  }
}

// Modifier la disponibilité du conducteur
async function updateDriverAvailability(req, res) {
  try {
    const userId = req.user.id_utilisateur;

    const user = await userService.updateDriverAvailability(
      userId,
      req.body.disponibilite
    );

    return res.status(200).json({
      message: "Disponibilité modifiée avec succès",
      user
    });
  } catch (error) {
    const status = error.status || 500;

    if (status === 500) {
      console.error("Erreur modification disponibilité :", error);
    }

    return res.status(status).json({
      message: status === 500
        ? "Erreur interne du serveur"
        : error.message
    });
  }
}

module.exports = {
  getProfile,
  updateProfile,
  updateProfilePhoto,
  removeProfilePhoto,
  updateDriverLicense,
  updateDriverAvailability
};
