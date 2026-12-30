const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const Trainer = require("../models/Trainer");
const Branch = require("../models/Branch");
const Gym = require("../models/Gym");
const Member = require("../models/Member");
const Attendance = require("../models/Attendance");
const { emitAuditLog } = require("../services/superAdminAuditClient");

const loginTrainer = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const trainer = await Trainer.findOne({ email: normalizedEmail });

    if (!trainer || !trainer.password) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    if (trainer.status !== "ACTIVE") {
      return res.status(403).json({
        success: false,
        message: "Your Trainer account is inactive. Please contact your Gym Owner or Branch Manager.",
      });
    }

    const isMatch = await bcrypt.compare(password, trainer.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    const [branch, gym] = await Promise.all([
      Branch.findById(trainer.branchId),
      Gym.findById(trainer.gymId),
    ]);

    const payload = {
      userId: trainer._id,
      email: trainer.email,
      name: trainer.name,
      role: "TRAINER",
      tenantId: trainer.gymId,
      branchId: trainer.branchId,
      branchName: branch?.name || trainer.branchName || "Branch",
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET || "gym_saas_secret_key", {
      expiresIn: "1d",
    });

    emitAuditLog({
      action: "TRAINER_LOGIN",
      category: "AUTH",
      adminEmail: trainer.email,
      adminName: `${trainer.name} (Trainer)`,
      targetEntity: branch?.name || "Branch",
      targetId: trainer._id,
      details: { gymName: gym?.name, specialization: trainer.specialization },
    });

    return res.status(200).json({
      success: true,
      message: "Trainer login successful",
      token,
      user: {
        id: trainer._id,
        name: trainer.name,
        email: trainer.email,
        phone: trainer.phone,
        specialization: trainer.specialization,
        experience: trainer.experience,
        availability: trainer.availability,
        schedule: trainer.schedule,
        role: "TRAINER",
        tenantId: trainer.gymId,
        branchId: trainer.branchId,
        branchName: branch?.name || trainer.branchName || "Branch",
        gymName: gym?.name || "Gym Facility",
      },
    });
  } catch (error) {
    console.error("Trainer login error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const getTrainerMe = async (req, res) => {
  try {
    if (req.user?.role !== "TRAINER") {
      return res.status(403).json({ success: false, message: "Not a Trainer session" });
    }

    const trainer = await Trainer.findById(req.user.userId).select("-password");
    if (!trainer) {
      return res.status(404).json({ success: false, message: "Trainer not found" });
    }

    const [branch, gym] = await Promise.all([
      Branch.findById(trainer.branchId),
      Gym.findById(trainer.gymId),
    ]);

    return res.status(200).json({
      id: trainer._id,
      name: trainer.name,
      email: trainer.email,
      phone: trainer.phone,
      specialization: trainer.specialization,
      experience: trainer.experience,
      availability: trainer.availability,
      schedule: trainer.schedule,
      role: "TRAINER",
      tenantId: trainer.gymId,
      branchId: trainer.branchId,
      branchName: branch?.name || trainer.branchName || "Branch",
      gymName: gym?.name || "Gym Facility",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch trainer profile" });
  }
};

const getTrainerDashboard = async (req, res) => {
  try {
    if (req.user?.role !== "TRAINER") {
      return res.status(403).json({ success: false, message: "Not a Trainer session" });
    }

    const trainer = await Trainer.findById(req.user.userId).select("-password");
    if (!trainer) return res.status(404).json({ success: false, message: "Trainer not found" });

    const [branch, gym, assignedMembers, recentAttendance] = await Promise.all([
      Branch.findById(trainer.branchId),
      Gym.findById(trainer.gymId),
      Member.find({
        gymId: trainer.gymId,
        branchId: trainer.branchId,
        assignedTrainerId: trainer._id,
        isDeleted: false,
      }).sort({ createdAt: -1 }),
      Attendance.find({
        gymId: trainer.gymId,
        branchId: trainer.branchId,
      })
        .sort({ timestamp: -1 })
        .limit(30),
    ]);

    const now = new Date();
    const expiredByDate = gym?.planEndDate && new Date(gym.planEndDate) <= now;
    if (gym && expiredByDate && gym.subscriptionStatus !== "EXPIRED") {
      gym.subscriptionStatus = "EXPIRED";
      await gym.save();
    }
    const isSubscriptionExpired = Boolean(expiredByDate || gym?.subscriptionStatus === "EXPIRED");

    if (isSubscriptionExpired) {
      return res.status(200).json({
        success: true,
        data: {
          isSubscriptionExpired: true,
          gymName: gym?.name || "Gym Facility",
          branch,
          trainer,
          assignedMembers: [],
          memberAttendance: [],
        },
      });
    }

    const assignedIds = new Set(assignedMembers.map((m) => String(m._id)));
    const memberAttendance = recentAttendance.filter((a) => assignedIds.has(String(a.memberId)));

    return res.status(200).json({
      success: true,
      data: {
        isSubscriptionExpired: false,
        trainer,
        branch,
        assignedMembers,
        memberAttendance,
      },
    });
  } catch (error) {
    console.error("Trainer dashboard error:", error);
    return res.status(500).json({ success: false, message: "Failed to load trainer dashboard" });
  }
};

module.exports = {
  loginTrainer,
  getTrainerMe,
  getTrainerDashboard,
};
