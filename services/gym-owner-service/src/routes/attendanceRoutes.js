const express = require("express");
const router = express.Router();
const { authenticate, ensureGymContext } = require("../middleware/auth");
const {
  getAttendanceLogs,
  recordDirectCheckIn,
  recordCheckOut,
} = require("../controllers/attendanceController");

router.use(authenticate);
router.use(ensureGymContext);

router.get("/", getAttendanceLogs);
router.post("/checkin", recordDirectCheckIn);
router.patch("/:id/checkout", recordCheckOut);

module.exports = router;
