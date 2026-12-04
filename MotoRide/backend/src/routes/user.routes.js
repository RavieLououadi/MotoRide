
const express = require("express");

const userController = require("../controllers/user.controller");
const authenticate = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/role.middleware");
const uploadProfilePhoto = require("../middlewares/profile-photo.middleware");

const router = express.Router();

// Consulter son profil (CLIENT ou CONDUCTEUR)
router.get(
  "/me",
  authenticate,
  authorizeRoles("CLIENT", "CONDUCTEUR"),
  userController.getProfile
);

// Modifier son profil personnel (CLIENT ou CONDUCTEUR)
router.patch(
  "/me",
  authenticate,
  authorizeRoles("CLIENT", "CONDUCTEUR"),
  userController.updateProfile
);

router.post(
  "/me/photo",
  authenticate,
  authorizeRoles("CLIENT", "CONDUCTEUR"),
  uploadProfilePhoto,
  userController.updateProfilePhoto
);

router.delete(
  "/me/photo",
  authenticate,
  authorizeRoles("CLIENT", "CONDUCTEUR"),
  userController.removeProfilePhoto
);

// Modifier son numéro de permis (CONDUCTEUR uniquement)
router.patch(
  "/driver/license",
  authenticate,
  authorizeRoles("CONDUCTEUR"),
  userController.updateDriverLicense
);

// Modifier sa disponibilité (CONDUCTEUR uniquement)
router.patch(
  "/driver/availability",
  authenticate,
  authorizeRoles("CONDUCTEUR"),
  userController.updateDriverAvailability
);

module.exports = router;
