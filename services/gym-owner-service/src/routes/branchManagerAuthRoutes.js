const express = require("express");
const router = express.Router();
const { loginBranchManager, getManagerMe } = require("../controllers/branchManagerAuthController");
const { authenticate } = require("../middleware/auth");

router.post("/login", loginBranchManager);
router.get("/me", authenticate, getManagerMe);

module.exports = router;
