const jwt = require("jsonwebtoken");
const Gym = require("../models/Gym");
const Branch = require("../models/Branch");

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ success: false, message: "No token provided, authorization denied" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "gym_saas_secret_key");

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Token is invalid or expired" });
  }
};

// Ensure gym exists for the user or resolve tenant/branch context for BRANCH_MANAGER
const ensureGymContext = async (req, res, next) => {
  try {
    const userId = req.user.userId || req.user.id;
    if (!userId) {
      return res.status(400).json({ success: false, message: "Invalid user token context" });
    }

    if (req.user.role === "BRANCH_MANAGER") {
      if (!req.user.tenantId) {
        return res.status(403).json({ success: false, message: "Invalid tenant context for Branch Manager" });
      }
      if (!req.user.branchId) {
        return res.status(403).json({
          success: false,
          message: "No branch is assigned to your manager account. Please contact your Gym Owner.",
        });
      }

      const gym = await Gym.findById(req.user.tenantId);
      if (!gym) {
        return res.status(404).json({ success: false, message: "Associated Gym not found" });
      }

      const branch = await Branch.findOne({ _id: req.user.branchId, gymId: gym._id, isDeleted: false });
      if (!branch) {
        return res.status(404).json({ success: false, message: "Assigned branch not found or inactive" });
      }

      req.gym = gym;
      req.branch = branch;
      req.branchId = branch._id;
      req.isBranchManager = true;

      const now = new Date();
      const expiredByDate = gym.planEndDate && new Date(gym.planEndDate) <= now;
      if (expiredByDate && gym.subscriptionStatus !== "EXPIRED") {
        gym.subscriptionStatus = "EXPIRED";
        await gym.save();
      }
      req.isGymExpired = Boolean(expiredByDate || gym.subscriptionStatus === "EXPIRED");
      return next();
    }

    let gym = await Gym.findOne({ ownerId: userId });

    if (!gym) {
      // Auto-create initial Gym workspace for owner (unconfigured)
      gym = await Gym.create({
        ownerId: userId,
        name: req.body?.name || req.body?.gymName || "",
        email: req.user.email || req.body?.email || req.body?.gymEmail || "",
        phone: req.body?.phone || req.body?.gymPhone || "",
        address: req.body?.address || req.body?.gymAddress || "",
        city: req.body?.city || "",
        state: req.body?.state || "",
        pincode: req.body?.pincode || "",
        country: req.body?.country || "India",
        ownerName: req.user.name || req.body?.ownerName || "",
        ownerPhone: req.body?.ownerPhone || "",
        ownerEmail: req.user.email || req.body?.ownerEmail || "",
        isConfigured: false,
        status: "ACTIVE",
        planName: "Starter Plan",
        maxBranches: 1,
        maxMembers: 500,
      });
    }

    req.gym = gym;
    req.isBranchManager = false;
    next();
  } catch (error) {
    console.error("Gym context error:", error);
    return res.status(500).json({ success: false, message: "Failed to resolve gym context" });
  }
};

// Restrict certain endpoints strictly to GYM_OWNER (not BRANCH_MANAGER)
const requireOwnerRole = (req, res, next) => {
  if (req.user?.role === "BRANCH_MANAGER") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Only Gym Owners can perform this action.",
    });
  }
  next();
};

// Block Branch Manager operational writes/reads when Gym Owner's subscription is expired
const requireActiveSubscription = (req, res, next) => {
  if (req.isBranchManager && req.isGymExpired) {
    return res.status(403).json({
      success: false,
      code: "SUBSCRIPTION_EXPIRED",
      message: "Your Gym Owner's subscription has expired. Dashboard access is locked until the plan is renewed.",
    });
  }
  next();
};

module.exports = {
  authenticate,
  ensureGymContext,
  requireOwnerRole,
  requireActiveSubscription,
};
