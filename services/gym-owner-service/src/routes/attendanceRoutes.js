const express = require("express");
const router = express.Router();
const { authenticate, ensureGymContext, requireActiveSubscription } = require("../middleware/auth");
const {
  getAttendanceLogs,
  recordDirectCheckIn,
  recordCheckOut,
} = require("../controllers/attendanceController");

router.use(authenticate);
router.use(ensureGymContext);
router.use(requireActiveSubscription);

router.get("/", getAttendanceLogs);
router.post("/checkin", recordDirectCheckIn);
router.patch("/:id/checkout", recordCheckOut);

module.exports = router;
