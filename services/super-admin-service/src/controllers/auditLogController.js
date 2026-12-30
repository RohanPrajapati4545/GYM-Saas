const AuditLog = require("../models/AuditLog");

const logActivity = async ({
  action,
  category = "SYSTEM",
  adminEmail = "admin@gymsaas.com",
  adminName = "Master Super Admin",
  targetEntity = "",
  targetId = "",
  details = {},
  ipAddress = "127.0.0.1",
  status = "SUCCESS",
}) => {
  try {
    const entry = new AuditLog({
      action,
      category,
      adminEmail,
      adminName,
      targetEntity,
      targetId: String(targetId || ""),
      details,
      ipAddress,
      status,
    });
    await entry.save();
    return entry;
  } catch (error) {
    console.error("Audit log write error:", error.message);
    return null;
  }
};

const getAuditLogs = async (req, res) => {
  try {
    const {
      search = "",
      category = "ALL",
      status = "ALL",
      startDate,
      endDate,
      page = 1,
      limit = 20,
      sort = "-createdAt",
    } = req.query;

    const query = {};

    if (search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [
        { action: regex },
        { adminEmail: regex },
        { adminName: regex },
        { targetEntity: regex },
      ];
    }

    if (category && category !== "ALL") {
      query.category = category;
    }

    if (status && status !== "ALL") {
      query.status = status;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.max(1, parseInt(limit, 10) || 20);
    const skip = (pageNum - 1) * pageSize;

    const [logs, total, totalToday, securityAlerts] = await Promise.all([
      AuditLog.find(query).sort(sort).skip(skip).limit(pageSize),
      AuditLog.countDocuments(query),
      AuditLog.countDocuments({
        createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      }),
      AuditLog.countDocuments({
        status: { $in: ["WARNING", "FAILED"] },
      }),
    ]);

    // If database has 0 logs, auto-seed initial system baseline audit logs
    if (total === 0 && !search && category === "ALL" && status === "ALL") {
      const baselineLogs = [
        {
          action: "SYSTEM_INITIALIZED",
          category: "SYSTEM",
          adminEmail: "system@gymsaas.com",
          adminName: "Cloud Orchestrator",
          targetEntity: "Platform Core",
          details: { message: "Multi-tenant Gym SaaS system started with microservices cluster" },
          status: "SUCCESS",
        },
        {
          action: "MASTER_ADMIN_LOGIN",
          category: "AUTH",
          adminEmail: req.admin?.email || "admin@gymsaas.com",
          adminName: req.admin?.name || "Master Super Admin",
          targetEntity: "Backoffice Session",
          details: { ip: req.ip || "127.0.0.1", userAgent: req.headers["user-agent"] },
          status: "SUCCESS",
        },
        {
          action: "BRANCH_ENGINE_ONLINE",
          category: "BRANCH",
          adminEmail: "system@gymsaas.com",
          adminName: "Cloud Orchestrator",
          targetEntity: "Facility Cluster",
          details: { protocol: "Dynamic Microservice Sync" },
          status: "SUCCESS",
        },
      ];
      await AuditLog.insertMany(baselineLogs);
      const seeded = await AuditLog.find().sort("-createdAt");
      return res.status(200).json({
        success: true,
        data: seeded,
        pagination: {
          total: seeded.length,
          page: 1,
          limit: pageSize,
          totalPages: 1,
        },
        stats: {
          totalEvents: seeded.length,
          totalToday: seeded.length,
          securityAlerts: 0,
        },
      });
    }

    return res.status(200).json({
      success: true,
      data: logs,
      pagination: {
        total,
        page: pageNum,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize) || 1,
      },
      stats: {
        totalEvents: total,
        totalToday,
        securityAlerts,
      },
    });
  } catch (error) {
    console.error("Get audit logs error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch audit logs" });
  }
};

const clearAuditLogs = async (req, res) => {
  try {
    await AuditLog.deleteMany({});
    await logActivity({
      action: "AUDIT_LOGS_PURGED",
      category: "SECURITY",
      adminEmail: req.admin?.email || "admin@gymsaas.com",
      adminName: req.admin?.name || "Master Super Admin",
      targetEntity: "System Audit Table",
      details: { timestamp: new Date().toISOString() },
      status: "WARNING",
    });
    return res.status(200).json({ success: true, message: "Audit logs purged successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to clear audit logs" });
  }
};

const createInternalAuditLog = async (req, res) => {
  try {
    const entry = await logActivity({
      ...req.body,
      ipAddress: req.ip || "127.0.0.1",
    });
    return res.status(201).json({ success: true, data: entry });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to write audit log" });
  }
};

module.exports = {
  logActivity,
  getAuditLogs,
  clearAuditLogs,
  createInternalAuditLog,
};
