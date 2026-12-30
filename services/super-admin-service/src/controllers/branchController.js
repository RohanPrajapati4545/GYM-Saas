const Branch = require("../models/Branch");
const Gym = require("../models/Gym");
const { logActivity } = require("./auditLogController");
const gymOwnerServiceClient = require("../services/gymOwnerServiceClient");

const getBranches = async (req, res) => {
  try {
    const { search = "", gymId, status, page = 1, limit = 25, sort = "-createdAt" } = req.query;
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
    const pageSize = Math.max(1, parseInt(limit, 10) || 25);
    const skip = (pageNum - 1) * pageSize;

    const [localBranches, ownerBranches] = await Promise.all([
      Branch.find(query).populate("gymId", "name email status city").sort(sort).lean(),
      gymOwnerServiceClient.getBranches({ search, gymId, status }),
    ]);

    const combined = [...ownerBranches, ...localBranches].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    const total = combined.length;
    const paginated = combined.slice(skip, skip + pageSize);

    return res.status(200).json({
      success: true,
      data: paginated,
      pagination: {
        total,
        page: pageNum,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize) || 1,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch branches" });
  }
};

const getBranchById = async (req, res) => {
  try {
    const branch = await Branch.findOne({ _id: req.params.id, isDeleted: false }).populate("gymId", "name email status city");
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
    const { gymId, name, managerId, email, phone, address, city, state, status, openingTime, closingTime, customGymName } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Branch facility name is required" });
    }

    let targetGym = null;

    // 1. If explicit gymId passed
    if (gymId && gymId !== "ALL" && gymId !== "NEW" && gymId.match(/^[0-9a-fA-F]{24}$/)) {
      targetGym = await Gym.findOne({ _id: gymId, isDeleted: false });
    }

    // 2. If user selected to create a new gym alongside the branch
    if (!targetGym && customGymName && customGymName.trim()) {
      targetGym = new Gym({
        name: customGymName.trim(),
        email: email || `franchise_${Date.now()}@gymsaas.com`,
        phone: phone || "",
        city: city || "Mumbai",
        status: "ACTIVE",
      });
      await targetGym.save();

      await logActivity({
        action: "GYM_AUTO_CREATED",
        category: "GYM",
        adminEmail: req.admin?.email || "admin@gymsaas.com",
        adminName: req.admin?.name || "Master Super Admin",
        targetEntity: targetGym.name,
        targetId: targetGym._id,
        details: { source: "Branch Quick Integration", gymId: targetGym._id },
        status: "SUCCESS",
      });
    }

    // 3. Fallback to existing first active gym
    if (!targetGym) {
      targetGym = await Gym.findOne({ isDeleted: false });
    }

    // 4. Auto-generate primary gym if platform has 0 gyms yet
    if (!targetGym) {
      targetGym = new Gym({
        name: "Ro-Fitness Flagship Hub",
        email: "rofitness.master@gymsaas.com",
        phone: "+91 98765 43210",
        city: city || "Mumbai",
        state: state || "Maharashtra",
        status: "ACTIVE",
      });
      await targetGym.save();

      await logActivity({
        action: "FLAGSHIP_GYM_PROVISIONED",
        category: "GYM",
        adminEmail: req.admin?.email || "admin@gymsaas.com",
        adminName: req.admin?.name || "Master Super Admin",
        targetEntity: targetGym.name,
        targetId: targetGym._id,
        details: { reason: "Primary tenant provisioned during branch setup" },
        status: "SUCCESS",
      });
    }

    const branch = new Branch({
      gymId: targetGym._id,
      name: name.trim(),
      managerId: managerId || null,
      email: email ? email.trim().toLowerCase() : "",
      phone: phone || "",
      address: address || "",
      city: city || targetGym.city || "",
      state: state || targetGym.state || "",
      status: status || "ACTIVE",
      openingTime: openingTime || "06:00 AM",
      closingTime: closingTime || "10:00 PM",
    });

    await branch.save();

    const populatedBranch = await Branch.findById(branch._id).populate("gymId", "name email status city");

    // Dynamic Audit Log entry
    await logActivity({
      action: "BRANCH_CREATED",
      category: "BRANCH",
      adminEmail: req.admin?.email || "admin@gymsaas.com",
      adminName: req.admin?.name || "Master Super Admin",
      targetEntity: branch.name,
      targetId: branch._id,
      details: {
        gymName: targetGym.name,
        gymId: targetGym._id,
        city: branch.city,
        status: branch.status,
      },
      status: "SUCCESS",
    });

    return res.status(201).json({
      success: true,
      message: "Branch facility created and dynamically integrated successfully",
      data: populatedBranch,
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
    ).populate("gymId", "name email status city");

    if (!branch) {
      return res.status(404).json({ message: "Branch not found" });
    }

    await logActivity({
      action: "BRANCH_UPDATED",
      category: "BRANCH",
      adminEmail: req.admin?.email || "admin@gymsaas.com",
      adminName: req.admin?.name || "Master Super Admin",
      targetEntity: branch.name,
      targetId: branch._id,
      details: { updatedFields: Object.keys(req.body) },
      status: "SUCCESS",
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

    let branch = await Branch.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { status },
      { new: true }
    ).populate("gymId", "name email status city");

    if (!branch) {
      branch = await gymOwnerServiceClient.updateBranchStatus(req.params.id, status);
    }

    if (!branch) {
      return res.status(404).json({ message: "Branch not found" });
    }

    await logActivity({
      action: "BRANCH_STATUS_TOGGLED",
      category: "BRANCH",
      adminEmail: req.admin?.email || "admin@gymsaas.com",
      adminName: req.admin?.name || "Master Super Admin",
      targetEntity: branch.name,
      targetId: branch._id,
      details: { newStatus: status },
      status: "SUCCESS",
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

    await logActivity({
      action: "BRANCH_DELETED",
      category: "BRANCH",
      adminEmail: req.admin?.email || "admin@gymsaas.com",
      adminName: req.admin?.name || "Master Super Admin",
      targetEntity: branch.name,
      targetId: branch._id,
      details: { deletedAt: new Date().toISOString() },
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
