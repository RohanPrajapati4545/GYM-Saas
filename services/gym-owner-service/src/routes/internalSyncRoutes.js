const express = require("express");
const router = express.Router();
const { authenticate } = require("../middleware/auth");
const {
  getPlatformOverview,
  getInternalGyms,
  getInternalGymDetails,
  getInternalBranches,
  updateInternalGymStatus,
  updateInternalBranchStatus,
} = require("../controllers/internalSyncController");

const requireSuperAdmin = (req, res, next) => {
  if (req.user?.role !== "SUPER_ADMIN") {
    return res.status(403).json({ success: false, message: "Super Admin access required" });
  }
  next();
};

router.use(authenticate);
router.use(requireSuperAdmin);

router.get("/overview", getPlatformOverview);
router.get("/gyms", getInternalGyms);
router.get("/gyms/:id/details", getInternalGymDetails);
router.get("/branches", getInternalBranches);
router.patch("/gyms/:id/status", updateInternalGymStatus);
router.patch("/branches/:id/status", updateInternalBranchStatus);

module.exports = router;
