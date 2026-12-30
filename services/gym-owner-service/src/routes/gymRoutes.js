const express = require("express");
const router = express.Router();
const { authenticate, ensureGymContext, requireOwnerRole } = require("../middleware/auth");
const { getGymProfile, updateGymProfile, selectSubscriptionPlan } = require("../controllers/gymController");

router.use(authenticate);
router.use(ensureGymContext);

router.get("/profile", getGymProfile);
router.put("/profile", requireOwnerRole, updateGymProfile);
router.post("/select-plan", requireOwnerRole, selectSubscriptionPlan);

module.exports = router;
