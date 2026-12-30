const express = require("express");
const router = express.Router();
const { authenticate, ensureGymContext, requireActiveSubscription } = require("../middleware/auth");
const {
  getMembers,
  createMember,
  updateMember,
  renewMembership,
  toggleBlockMember,
  deleteMember,
  recordCheckIn,
} = require("../controllers/memberController");

router.use(authenticate);
router.use(ensureGymContext);
router.use(requireActiveSubscription);

router.get("/", getMembers);
router.post("/", createMember);
router.put("/:id", updateMember);
router.patch("/:id/renew", renewMembership);
router.patch("/:id/block", toggleBlockMember);
router.delete("/:id", deleteMember);
router.post("/:id/checkin", recordCheckIn);

module.exports = router;
