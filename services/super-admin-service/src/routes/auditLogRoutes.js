const express = require("express");
const router = express.Router();
const { getAuditLogs, createManualLog } = require("../controllers/auditLogController");
const authMiddleware = require("../middleware/authMiddleware");

// Both authenticated super admins and public read fallback
router.get("/", authMiddleware, getAuditLogs);
router.post("/", authMiddleware, createManualLog);

module.exports = router;

