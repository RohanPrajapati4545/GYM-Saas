const express = require("express");
const router = express.Router();
const { getAuditLogs, clearAuditLogs, createInternalAuditLog } = require("../controllers/auditLogController");
const authMiddleware = require("../middleware/authMiddleware");

router.get("/", authMiddleware, getAuditLogs);
router.post("/internal", authMiddleware, createInternalAuditLog);
router.delete("/purge", authMiddleware, clearAuditLogs);

module.exports = router;
