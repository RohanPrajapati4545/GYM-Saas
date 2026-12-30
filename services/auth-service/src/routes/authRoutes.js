const express = require("express");
const router = express.Router();
const { register, login, getMe } = require("../controllers/authController");
const {
  getOAuthProviders,
  googleAuthRedirect,
  googleAuthCallback,
  githubAuthRedirect,
  githubAuthCallback,
} = require("../controllers/oauthController");
const authMiddleware = require("../middleware/authMiddleware");

router.post("/register", register);
router.post("/login", login);
router.get("/me", authMiddleware, getMe);

// OAuth 2.0 Routes
router.get("/oauth/providers", getOAuthProviders);
router.get("/oauth/google", googleAuthRedirect);
router.get("/oauth/google/callback", googleAuthCallback);
router.get("/oauth/github", githubAuthRedirect);
router.get("/oauth/github/callback", githubAuthCallback);

module.exports = router;
