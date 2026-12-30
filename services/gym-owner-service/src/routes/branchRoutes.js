const express = require("express");
const router = express.Router();
const { authenticate, ensureGymContext, requireOwnerRole } = require("../middleware/auth");
const {
  getBranches,
  createBranch,
  updateBranch,
  deleteBranch,
} = require("../controllers/branchController");

router.use(authenticate);
router.use(ensureGymContext);

router.get("/", getBranches);
router.post("/", requireOwnerRole, createBranch);
router.put("/:id", requireOwnerRole, updateBranch);
router.delete("/:id", requireOwnerRole, deleteBranch);

module.exports = router;
