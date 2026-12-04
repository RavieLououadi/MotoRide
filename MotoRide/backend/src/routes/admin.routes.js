
const express = require("express");
const router = express.Router();

const adminController = require("../controllers/admin.controller");

const authModule = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/role.middleware");

const authenticate = authModule.authenticate || authModule;

// Toutes les routes sont réservées aux administrateurs
router.use(authenticate);
router.use(authorizeRoles("ADMIN"));

// ==========================================
// UTILISATEURS
// ==========================================

// GET /api/admin/users
router.get("/users", adminController.getAllUsers);

// GET /api/admin/users/:id
router.get("/users/:id", adminController.getUserById);

// PATCH /api/admin/users/:id/status
router.patch("/users/:id/status", adminController.updateUserStatus);

// ==========================================
// CONDUCTEURS
// ==========================================

// GET /api/admin/drivers
router.get("/drivers", adminController.getAllDrivers);

// ==========================================
// COURSES
// ==========================================

// GET /api/admin/rides
router.get("/rides", adminController.getAllRides);

// ==========================================
// ÉVALUATIONS
// ==========================================

// GET /api/admin/evaluations
router.get("/evaluations", adminController.getAllEvaluations);

// ==========================================
// STATISTIQUES
// ==========================================

// GET /api/admin/statistics
router.get("/statistics", adminController.getDashboardStatistics);

module.exports = router;
