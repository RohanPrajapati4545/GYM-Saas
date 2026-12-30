const jwt = require("jsonwebtoken");

const getServiceToken = () => {
  return jwt.sign(
    { userId: "gym-owner-service-internal", role: "SUPER_ADMIN" },
    process.env.JWT_SECRET || "gym_saas_secret_key",
    { expiresIn: "15m" }
  );
};

const emitAuditLog = async ({
  action,
  category = "SYSTEM",
  adminEmail = "system@gymsaas.com",
  adminName = "Gym Workspace",
  targetEntity = "",
  targetId = "",
  details = {},
  status = "SUCCESS",
}) => {
  try {
    const baseURL = process.env.SUPER_ADMIN_SERVICE_URL || "http://localhost:5002";
    await fetch(`${baseURL}/api/admin/audit-logs/internal`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getServiceToken()}`,
      },
      body: JSON.stringify({
        action,
        category,
        adminEmail,
        adminName,
        targetEntity,
        targetId: String(targetId || ""),
        details,
        status,
      }),
    });
  } catch (err) {
    // Non-blocking: never fail main operation if super-admin-service is restarting
  }
};

module.exports = { emitAuditLog };
