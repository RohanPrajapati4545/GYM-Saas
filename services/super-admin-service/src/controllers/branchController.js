const Branch = require("../models/Branch");
const Gym = require("../models/Gym");
const mongoose = require("mongoose");
const { recordAudit } = require("./auditLogController");

const getBranches = async (req, res) => {
  try {
    const { search = "", gymId, status, page = 1, limit = 10, sort = "-createdAt" } = req.query;
    const query = { isDeleted: false };

    if (search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [{ name: regex }, { city: regex }, { phone: regex }, { email: regex }];
    }

    if (gymId && gymId !== "ALL") {
      query.gymId = gymId;
    }

    if (status && status !== "ALL") {
      query.status = status;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.max(1, parseInt(limit, 10) || 10);
    const skip = (pageNum - 1) * pageSize;

    const [branches, total] = await Promise.all([
      Branch.find(query).populate("gymId", "name email status").sort(sort).skip(skip).limit(pageSize),
      Branch.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      data: branches,
      pagination: {
        total,
        page: pageNum,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize) || 1,
      },
    });
  } catch (error) {
    console.error("Get branches error:", error);
    return res.status(500).json({ message: "Failed to fetch branches" });
  }
};

const getBranchById = async (req, res) => {
  try {
    const branch = await Branch.findOne({ _id: req.params.id, isDeleted: false }).populate("gymId", "name email");
    if (!branch) {
      return res.status(404).json({ message: "Branch not found" });
    }
    return res.status(200).json({ success: true, data: branch });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch branch" });
  }
};

const createBranch = async (req, res) => {
  try {
    const {
      gymId,
      gymName,
      name,
      managerId,
      email,
      phone,
      address,
      city,
      state,
      status,
      openingTime,
      closingTime,
      capacity,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Branch name is required" });
    }

    // Dynamic Gym Linking: Find by ID, name, or auto-create if not exists
    let targetGym = null;

    if (gymId && mongoose.Types.ObjectId.isValid(gymId)) {
      targetGym = await Gym.findOne({ _id: gymId, isDeleted: false });
    }

    if (!targetGym && (gymName || gymId)) {
      const lookupName = gymName || gymId;
      targetGym = await Gym.findOne({
        name: new RegExp(`^${lookupName.trim()}$`, "i"),
        isDeleted: false,
      });
    }

    // If still no gym exists in system, dynamically provision the parent gym franchise
    if (!targetGym) {
      const defaultGymName = (gymName && gymName.trim()) || "Ro-Fitness Franchise";
      targetGym = await Gym.create({
        name: defaultGymName,
        email: email ? email.trim().toLowerCase() : "contact@ro-fitness.com",
        phone: phone || "+91 98765 43210",
        address: address || "Main Corporate Avenue",
        city: city || "Mumbai",
        state: state || "Maharashtra",
        status: "ACTIVE",
      });
      await recordAudit(req, {
        action: "AUTO_CREATE_GYM",
        module: "GYMS",
        target: targetGym.name,
        targetId: targetGym._id,
        details: { reason: "Auto-provisioned during dynamic branch registration" },
      });
    }

    const branch = new Branch({
      gymId: targetGym._id,
      name: name.trim(),
      managerId: managerId || null,
      email: email ? email.trim().toLowerCase() : targetGym.email || "",
      phone: phone || targetGym.phone || "",
      address: address || "",
      city: city || "Mumbai",
      state: state || "Maharashtra",
      status: status || "ACTIVE",
      openingTime: openingTime || "06:00 AM",
      closingTime: closingTime || "10:00 PM",
      capacity: capacity ? Number(capacity) : 300,
    });

    await branch.save();
    await branch.populate("gymId", "name email status");

    await recordAudit(req, {
      action: "CREATE_BRANCH",
      module: "BRANCHES",
      target: branch.name,
      targetId: branch._id,
      details: {
        gymName: targetGym.name,
        city: branch.city,
        status: branch.status,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Branch created successfully",
      data: branch,
    });
  } catch (error) {
    console.error("Create branch error:", error);
    return res.status(500).json({ message: error.message || "Failed to create branch" });
  }
};

const updateBranch = async (req, res) => {
  try {
    const branch = await Branch.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      req.body,
      { new: true, runValidators: true }
    ).populate("gymId", "name email");

    if (!branch) {
      return res.status(404).json({ message: "Branch not found" });
    }

    await recordAudit(req, {
      action: "UPDATE_BRANCH",
      module: "BRANCHES",
      target: branch.name,
      targetId: branch._id,
      details: req.body,
    });

    return res.status(200).json({
      success: true,
      message: "Branch updated successfully",
      data: branch,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update branch" });
  }
};

const updateBranchStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["ACTIVE", "INACTIVE"].includes(status)) {
      return res.status(400).json({ message: "Invalid branch status" });
    }

    const branch = await Branch.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { status },
      { new: true }
    ).populate("gymId", "name email");

    if (!branch) {
      return res.status(404).json({ message: "Branch not found" });
    }

    await recordAudit(req, {
      action: "UPDATE_BRANCH_STATUS",
      module: "BRANCHES",
      target: branch.name,
      targetId: branch._id,
      details: { newStatus: status },
    });

    return res.status(200).json({
      success: true,
      message: `Branch status updated to ${status}`,
      data: branch,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update branch status" });
  }
};

const deleteBranch = async (req, res) => {
  try {
    const branch = await Branch.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { isDeleted: true, status: "INACTIVE" },
      { new: true }
    );

    if (!branch) {
      return res.status(404).json({ message: "Branch not found" });
    }

    await recordAudit(req, {
      action: "DELETE_BRANCH",
      module: "BRANCHES",
      target: branch.name,
      targetId: branch._id,
      status: "WARNING",
    });

    return res.status(200).json({
      success: true,
      message: "Branch deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete branch" });
  }
};

module.exports = {
  getBranches,
  getBranchById,
  createBranch,
  updateBranch,
  updateBranchStatus,
  deleteBranch,
};
