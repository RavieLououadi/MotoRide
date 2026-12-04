const express = require("express");
const authController = require("../controllers/auth.controller");
const {
  accountEmailLimiter,
  loginLimiter
} = require("../middlewares/auth-rate-limits");

const router = express.Router();

router.post("/register", accountEmailLimiter, authController.register);
router.post("/login", loginLimiter, authController.login);
router.post("/email/verify", accountEmailLimiter, authController.verifyEmail);
router.post("/email/resend", accountEmailLimiter, authController.resendVerification);
router.post("/password/forgot", accountEmailLimiter, authController.requestPasswordReset);
router.post("/password/reset", accountEmailLimiter, authController.resetPassword);

module.exports = router;
