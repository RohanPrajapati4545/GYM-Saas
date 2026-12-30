const express = require("express");
const router = express.Router();
const { authenticate, ensureGymContext, requireOwnerRole } = require("../middleware/auth");
const {
  getRazorpayConfig,
  createRazorpayOrder,
  verifyRazorpayPayment,
} = require("../controllers/razorpayController");

router.use(authenticate);
router.use(ensureGymContext);
router.use(requireOwnerRole);

router.get("/config", getRazorpayConfig);
router.post("/create-order", createRazorpayOrder);
router.post("/verify", verifyRazorpayPayment);

module.exports = router;
