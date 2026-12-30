const express = require("express");
const router = express.Router();
const { loginTrainer, getTrainerMe, getTrainerDashboard } = require("../controllers/trainerAuthController");
const { authenticate } = require("../middleware/auth");

router.post("/login", loginTrainer);
router.get("/me", authenticate, getTrainerMe);
router.get("/dashboard", authenticate, getTrainerDashboard);

module.exports = router;
