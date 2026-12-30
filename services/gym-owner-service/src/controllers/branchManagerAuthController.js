const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const BranchManager = require("../models/BranchManager");
const Branch = require("../models/Branch");
const Gym = require("../models/Gym");
const { emitAuditLog } = require("../services/superAdminAuditClient");

const loginBranchManager = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const manager = await BranchManager.findOne({ email: normalizedEmail });

    if (!manager) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    if (manager.status !== "ACTIVE") {
      return res.status(403).json({
        success: false,
        message: "Your Branch Manager account is inactive. Please contact your Gym Owner.",
      });
    }

    const isMatch = await bcrypt.compare(password, manager.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    if (!manager.branchId) {
      return res.status(403).json({
        success: false,
        message: "No gym branch is assigned to your account yet. Please contact your Gym Owner.",
      });
    }

    const [branch, gym] = await Promise.all([
      Branch.findOne({ _id: manager.branchId, isDeleted: false }),
      Gym.findById(manager.gymId),
    ]);

    if (!branch) {
      return res.status(403).json({
        success: false,
        message: "Assigned branch not found or has been removed.",
      });
    }

    const payload = {
      userId: manager._id,
      email: manager.email,
      name: manager.name,
      role: "BRANCH_MANAGER",
      tenantId: manager.gymId,
      branchId: manager.branchId,
      branchName: branch.name,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET || "gym_saas_secret_key", {
      expiresIn: "1d",
    });

    emitAuditLog({
      action: "BRANCH_MANAGER_LOGIN",
      category: "AUTH",
      adminEmail: manager.email,
      adminName: `${manager.name} (Branch Manager)`,
      targetEntity: branch.name,
      targetId: manager._id,
      details: { gymName: gym?.name, branchName: branch.name },
    });

    return res.status(200).json({
      success: true,
      message: "Branch Manager login successful",
      token,
      user: {
        id: manager._id,
        name: manager.name,
        email: manager.email,
        phone: manager.phone,
        role: "BRANCH_MANAGER",
        tenantId: manager.gymId,
        branchId: manager.branchId,
        branchName: branch.name,
        gymName: gym?.name || "Gym Facility",
      },
    });
  } catch (error) {
    console.error("Branch Manager login error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const getManagerMe = async (req, res) => {
  try {
    if (req.user?.role !== "BRANCH_MANAGER") {
      return res.status(403).json({ success: false, message: "Not a Branch Manager session" });
    }

    const manager = await BranchManager.findById(req.user.userId).select("-password");
    if (!manager) {
      return res.status(404).json({ success: false, message: "Branch Manager not found" });
    }

    const [branch, gym] = await Promise.all([
      manager.branchId ? Branch.findOne({ _id: manager.branchId, isDeleted: false }) : null,
      Gym.findById(manager.gymId),
    ]);

    return res.status(200).json({
      id: manager._id,
      name: manager.name,
      email: manager.email,
      phone: manager.phone,
      role: "BRANCH_MANAGER",
      tenantId: manager.gymId,
      branchId: manager.branchId,
      branchName: branch?.name || manager.branchName,
      gymName: gym?.name || "Gym Facility",
      status: manager.status,
    });
  } catch (error) {
    console.error("Get manager me error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch manager profile" });
  }
};

module.exports = {
  loginBranchManager,
  getManagerMe,
};
