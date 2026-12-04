const express = require("express");

const rideController = require("../controllers/ride.controller");

const authModule = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/role.middleware");

const router = express.Router();

const authenticate = authModule.authenticate || authModule;

// 0. ESTIMER UNE COURSE (CLIENT)
router.post(
  "/estimate",
  authenticate,
  authorizeRoles("CLIENT"),
  rideController.estimateRide
);

// 1. CRÉER UNE COURSE (CLIENT)
router.post(
  "/",
  authenticate,
  authorizeRoles("CLIENT"),
  rideController.createRide
);

// 2. HISTORIQUE DES COURSES (CLIENT)
router.get(
  "/history",
  authenticate,
  authorizeRoles("CLIENT"),
  rideController.getRideHistory
);

// 3. COURSES DISPONIBLES (CONDUCTEUR)
router.get(
  "/available",
  authenticate,
  authorizeRoles("CONDUCTEUR"),
  rideController.getAvailableRides
);

// 4. MES COURSES ACTUELLES (CONDUCTEUR)
router.get(
  "/my-rides",
  authenticate,
  authorizeRoles("CONDUCTEUR"),
  rideController.getDriverRides
);

// 5. HISTORIQUE DES COURSES (CONDUCTEUR)
router.get(
  "/driver-history",
  authenticate,
  authorizeRoles("CONDUCTEUR"),
  rideController.getDriverRideHistory
);

// 6. ÉVALUATIONS REÇUES (CONDUCTEUR)
router.get(
  "/driver-evaluations",
  authenticate,
  authorizeRoles("CONDUCTEUR"),
  rideController.getDriverEvaluations
);

// 7. REVENUS ET STATISTIQUES (CONDUCTEUR)
router.get(
  "/driver-statistics",
  authenticate,
  authorizeRoles("CONDUCTEUR"),
  rideController.getDriverStatistics
);

// 8. ACCEPTER UNE COURSE (CONDUCTEUR)
router.post(
  "/:id/accept",
  authenticate,
  authorizeRoles("CONDUCTEUR"),
  rideController.acceptRide
);

// 9. REFUSER UNE COURSE (CONDUCTEUR)
router.post(
  "/:id/refuse",
  authenticate,
  authorizeRoles("CONDUCTEUR"),
  rideController.refuseRide
);

// 10. DÉMARRER UNE COURSE (CONDUCTEUR)
router.post(
  "/:id/start",
  authenticate,
  authorizeRoles("CONDUCTEUR"),
  rideController.startRide
);

// 11. TERMINER UNE COURSE (CONDUCTEUR)
router.post(
  "/:id/finish",
  authenticate,
  authorizeRoles("CONDUCTEUR"),
  rideController.finishRide
);

// 11 bis. POSITION DU CONDUCTEUR (CONDUCTEUR)
router.post(
  "/:id/position",
  authenticate,
  authorizeRoles("CONDUCTEUR"),
  rideController.updateDriverPosition
);

// 12. ANNULER UNE COURSE (CLIENT)
router.delete(
  "/:id/cancel",
  authenticate,
  authorizeRoles("CLIENT"),
  rideController.cancelRide
);

// 13. ÉVALUER UN CONDUCTEUR (CLIENT)
router.post(
  "/:id/evaluation",
  authenticate,
  authorizeRoles("CLIENT"),
  rideController.createEvaluation
);

// 14. DÉTAILS D'UNE COURSE (CLIENT)
router.get(
  "/:id",
  authenticate,
  authorizeRoles("CLIENT"),
  rideController.getRideDetails
);

module.exports = router;