
const express = require("express");

const motoController = require("../controllers/moto.controller");

const authModule = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/role.middleware");
const uploadMotoDocuments = require("../middlewares/upload.middleware");

const router = express.Router();

const authenticate = authModule.authenticate || authModule;

// ==========================================
// ROUTES CONDUCTEUR
// ==========================================

// 1. Déposer les justificatifs de la moto
router.post(
  "/documents",
  authenticate,
  authorizeRoles("CONDUCTEUR"),
  uploadMotoDocuments,
  motoController.submitMotoDocuments
);

// 2. Consulter mes demandes de validation
router.get(
  "/my-requests",
  authenticate,
  authorizeRoles("CONDUCTEUR"),
  motoController.getDriverMotoRequests
);

// 3. Consulter mes motos validées
router.get(
  "/my-motos",
  authenticate,
  authorizeRoles("CONDUCTEUR"),
  motoController.getDriverValidatedMotos
);

// ==========================================
// ROUTES ADMINISTRATEUR
// ==========================================

// 4. Consulter toutes les demandes de validation
router.get(
  "/admin/requests",
  authenticate,
  authorizeRoles("ADMIN"),
  motoController.getAdminMotoRequests
);

// 5. Consulter une demande précise
router.get(
  "/admin/requests/:id",
  authenticate,
  authorizeRoles("ADMIN"),
  motoController.getMotoRequestById
);

// 6. Consulter les justificatifs
router.get(
  "/admin/requests/:id/documents/:type",
  authenticate,
  authorizeRoles("ADMIN"),
  motoController.getMotoDocument
);

// 7. Valider une demande et enregistrer la moto
router.patch(
  "/admin/requests/:id/validate",
  authenticate,
  authorizeRoles("ADMIN"),
  motoController.validateMotoRequest
);

// 8. Refuser une demande
router.patch(
  "/admin/requests/:id/refuse",
  authenticate,
  authorizeRoles("ADMIN"),
  motoController.refuseMotoRequest
);

module.exports = router;
