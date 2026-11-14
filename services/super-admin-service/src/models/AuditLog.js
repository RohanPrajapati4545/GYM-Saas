const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    adminId: {
      type: String,
      default: "system",
    },
    adminName: {
      type: String,
      default: "Super Admin",
    },
    adminEmail: {
      type: String,
      default: "admin@gymsaas.com",
    },
    action: {
      type: String,
      required: true,
      trim: true,
    },
    module: {
      type: String,
      enum: ["BRANCHES", "GYMS", "PLANS", "USERS", "SETTINGS", "CMS", "AUTH", "INQUIRIES", "SYSTEM"],
      default: "SYSTEM",
    },
    target: {
      type: String,
      default: "",
    },
    targetId: {
      type: String,
      default: null,
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ipAddress: {
      type: String,
      default: "127.0.0.1",
    },
    status: {
      type: String,
      enum: ["SUCCESS", "WARNING", "FAILED"],
      default: "SUCCESS",
    },
  },
  {
    timestamps: true,
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ module: 1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ adminEmail: 1 });

module.exports = mongoose.model("AuditLog", auditLogSchema);

