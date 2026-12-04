
const motoService = require("../services/moto.service");
const path = require("path");
const fs = require("fs");

// Dossier privé des documents
const uploadDirectory = path.resolve(
  __dirname,
  "../uploads/motos"
);

// ==========================================
// 1. CONDUCTEUR : DÉPOSER LES DOCUMENTS
// ==========================================

async function submitMotoDocuments(req, res) {
  try {
    const driverId = req.user?.id_utilisateur;

    const carteGrise = req.files?.carte_grise?.[0];
    const permis = req.files?.permis?.[0];
    const assurance = req.files?.assurance?.[0];

    const result = await motoService.submitMotoDocuments(
      driverId,
      carteGrise,
      permis,
      assurance
    );

    return res.status(201).json({
      message:
        "Documents transmis avec succès. Votre demande est en attente de validation.",
      request: result
    });
  } catch (error) {
    const files = Object.values(req.files || {}).flat();
    await Promise.all(files.map((file) =>
      fs.promises.rm(file.path, { force: true })
    ));
    if (!error.status || error.status >= 500) {
      console.error("Échec de l'enregistrement d'une demande de moto.");
      return res.status(500).json({
        message: "Erreur lors de l'envoi des documents."
      });
    }
    return res.status(error.status).json({ message: error.message });
  }
}

// ==========================================
// 2. CONDUCTEUR : CONSULTER SES DEMANDES
// ==========================================

async function getDriverMotoRequests(req, res) {
  try {
    const driverId = req.user?.id_utilisateur;

    const requests = await motoService.getDriverMotoRequests(driverId);

    return res.status(200).json({
      message: "Demandes récupérées avec succès.",
      requests
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      message: error.message || "Erreur lors de la récupération des demandes."
    });
  }
}

// ==========================================
// 3. CONDUCTEUR : CONSULTER SES MOTOS VALIDÉES
// ==========================================

async function getDriverValidatedMotos(req, res) {
  try {
    const driverId = req.user?.id_utilisateur;

    const motos = await motoService.getDriverValidatedMotos(driverId);

    return res.status(200).json({
      message: "Motos validées récupérées avec succès.",
      total: motos.length,
      motos
    });
  } catch (error) {
    console.error(error);

    return res.status(error.status || 500).json({
      message: error.message || "Erreur lors de la récupération des motos."
    });
  }
}

// ==========================================
// 4. ADMIN : CONSULTER TOUTES LES DEMANDES
// ==========================================

async function getAdminMotoRequests(req, res) {
  try {
    const requests = await motoService.getAdminMotoRequests();

    return res.status(200).json({
      message: "Demandes de validation récupérées avec succès.",
      total: requests.length,
      requests
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Erreur lors de la récupération des demandes."
    });
  }
}

// ==========================================
// 5. ADMIN : CONSULTER UNE DEMANDE
// ==========================================

async function getMotoRequestById(req, res) {
  try {
    const request = await motoService.getMotoRequestById(
      req.params.id
    );

    return res.status(200).json({
      message: "Demande récupérée avec succès.",
      request
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      message: error.message || "Erreur lors de la récupération de la demande."
    });
  }
}

// ==========================================
// 6. ADMIN : OUVRIR UN DOCUMENT
// ==========================================

async function getMotoDocument(req, res) {
  try {
    const request = await motoService.getMotoRequestById(
      req.params.id
    );

    let filename;

    if (req.params.type === "carte-grise") {
      filename = request.chemin_carte_grise;
    } else if (req.params.type === "permis") {
      filename = request.chemin_permis;
    } else if (req.params.type === "assurance") {
      filename = request.chemin_assurance;
    } else {
      return res.status(400).json({
        message: "Type de document invalide."
      });
    }

    // Empêcher toute tentative de sortir du dossier privé
    const safeFilename = path.basename(filename);
    const filePath = path.resolve(
      uploadDirectory,
      safeFilename
    );

    if (!filePath.startsWith(uploadDirectory + path.sep)) {
      return res.status(403).json({
        message: "Accès au document interdit."
      });
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        message: "Document introuvable."
      });
    }

    return res.sendFile(filePath, (error) => {
      if (error && !res.headersSent) {
        res.status(500).json({
          message: "Impossible d'ouvrir le document."
        });
      }
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      message: error.message || "Erreur lors de l'ouverture du document."
    });
  }
}

// ==========================================
// 7. ADMIN : VALIDER UNE MOTO
// ==========================================

async function validateMotoRequest(req, res) {
  try {
    req.body.verifie_par = req.user?.id_utilisateur;
    const result = await motoService.validateMotoRequest(
      req.params.id,
      req.body
    );

    return res.status(200).json({
      message: "Moto validée et enregistrée avec succès.",
      moto: result
    });
  } catch (error) {
    console.error(error);

    let status = error.status || 500;

    if (error.code === "ER_DUP_ENTRY") {
      status = 409;
    }

    return res.status(status).json({
      message:
        error.code === "ER_DUP_ENTRY"
          ? "Cette immatriculation est déjà enregistrée."
          : error.message || "Erreur lors de la validation de la moto."
    });
  }
}

// ==========================================
// 8. ADMIN : REFUSER UNE DEMANDE
// ==========================================

async function refuseMotoRequest(req, res) {
  try {
    const result = await motoService.refuseMotoRequest(
      req.params.id,
      req.body.motif_refus
    );

    return res.status(200).json({
      message: "Demande refusée avec succès.",
      request: result
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      message: error.message || "Erreur lors du refus de la demande."
    });
  }
}

// ==========================================
// 9. EXPORTER LES CONTRÔLEURS
// ==========================================

module.exports = {
  submitMotoDocuments,
  getDriverMotoRequests,
  getDriverValidatedMotos,

  getAdminMotoRequests,
  getMotoRequestById,
  getMotoDocument,
  validateMotoRequest,
  refuseMotoRequest
};
