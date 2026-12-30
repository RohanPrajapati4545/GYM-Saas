const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ["GYM", "BRANCH", "USER", "PLAN", "SETTINGS", "CMS", "AUTH", "SECURITY", "SYSTEM"],
      default: "SYSTEM",
    },
    adminEmail: {
      type: String,
      default: "admin@gymsaas.com",
    },
    adminName: {
      type: String,
      default: "Master Super Admin",
    },
    targetEntity: {
      type: String,
      default: "",
    },
    targetId: {
      type: String,
      default: "",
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
      enum: ["SUCCESS", "FAILED", "WARNING", "INFO"],
      default: "SUCCESS",
    },
  },
  {
    timestamps: true,
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ category: 1 });
auditLogSchema.index({ action: 1 });

module.exports = mongoose.model("AuditLog", auditLogSchema);
