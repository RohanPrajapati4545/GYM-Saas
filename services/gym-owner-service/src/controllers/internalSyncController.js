const Gym = require("../models/Gym");
const Branch = require("../models/Branch");
const BranchManager = require("../models/BranchManager");
const Trainer = require("../models/Trainer");
const Staff = require("../models/Staff");
const Member = require("../models/Member");
const Payment = require("../models/Payment");
const Lead = require("../models/Lead");
const Expense = require("../models/Expense");
const Product = require("../models/Product");
const Equipment = require("../models/Equipment");
const Attendance = require("../models/Attendance");

const getPlatformOverview = async (req, res) => {
  try {
    const [
      gyms,
      branches,
      managersCount,
      trainersCount,
      staffCount,
      membersCount,
      completedPayments,
    ] = await Promise.all([
      Gym.find({ isConfigured: true }).sort({ createdAt: -1 }).lean(),
      Branch.find({ isDeleted: false }).populate("gymId", "name email city status").sort({ createdAt: -1 }).lean(),
      BranchManager.countDocuments(),
      Trainer.countDocuments(),
      Staff.countDocuments(),
      Member.countDocuments({ isDeleted: false }),
      Payment.find({ status: "COMPLETED" }).select("amount").lean(),
    ]);

    const totalRevenue = completedPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const activeGyms = gyms.filter((g) => g.status === "ACTIVE").length;

    return res.status(200).json({
      success: true,
      data: {
        counts: {
          totalGyms: gyms.length,
          activeGyms,
          inactiveGyms: gyms.length - activeGyms,
          totalBranches: branches.length,
          totalBranchManagers: managersCount,
          totalTrainers: trainersCount,
          totalStaff: staffCount,
          totalMembers: membersCount,
          totalRevenue,
        },
        recentGyms: gyms.slice(0, 5),
        recentBranches: branches.slice(0, 5),
      },
    });
  } catch (error) {
    console.error("Internal overview error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch owner service overview" });
  }
};

const getInternalGyms = async (req, res) => {
  try {
    const { search = "", status } = req.query;
    const query = { isConfigured: true };
    if (status && status !== "ALL") query.status = status;
    if (search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [{ name: regex }, { email: regex }, { ownerEmail: regex }, { city: regex }, { phone: regex }];
    }

    const gyms = await Gym.find(query).sort({ createdAt: -1 }).lean();

    const mapped = await Promise.all(
      gyms.map(async (g) => {
        const gymId = g._id;
        const [
          branches,
          managers,
          trainers,
          staff,
          members,
          leads,
          paymentsList,
          expensesList,
          products,
          equipment,
          attendance,
        ] = await Promise.all([
          Branch.countDocuments({ gymId, isDeleted: false }),
          BranchManager.countDocuments({ gymId }),
          Trainer.countDocuments({ gymId }),
          Staff.countDocuments({ gymId }),
          Member.countDocuments({ gymId, isDeleted: false }),
          Lead.countDocuments({ gymId }),
          Payment.find({ gymId }).select("amount status").lean(),
          Expense.find({ gymId }).select("amount").lean(),
          Product.countDocuments({ gymId }),
          Equipment.countDocuments({ gymId }),
          Attendance.countDocuments({ gymId }),
        ]);

        const totalRevenue = paymentsList
          .filter((p) => p.status === "COMPLETED")
          .reduce((s, p) => s + (Number(p.amount) || 0), 0);
        const totalExpenses = expensesList.reduce((s, e) => s + (Number(e.amount) || 0), 0);
        const payments = paymentsList.length;
        const expenses = expensesList.length;
        const totalRecords =
          branches + managers + trainers + staff + members + leads + payments + expenses + products + equipment + attendance;

        return {
          ...g,
          sourceService: "GYM_OWNER_SERVICE",
          subscriptionPlan: g.planName
            ? { name: g.planName, price: g.planPrice || 0, billingCycle: g.billingCycle || "MONTHLY" }
            : null,
          dataMetrics: {
            branches,
            managers,
            trainers,
            staff,
            members,
            leads,
            payments,
            expenses,
            products,
            equipment,
            attendance,
            totalRecords,
            totalRevenue,
            totalExpenses,
          },
        };
      })
    );

    return res.status(200).json({ success: true, data: mapped });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch owner gyms" });
  }
};

const getInternalBranches = async (req, res) => {
  try {
    const { search = "", gymId, status } = req.query;
    const query = { isDeleted: false };
    if (gymId && gymId !== "ALL") query.gymId = gymId;
    if (status && status !== "ALL") query.status = status;
    if (search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [{ name: regex }, { city: regex }, { phone: regex }, { email: regex }];
    }

    const branches = await Branch.find(query)
      .populate("gymId", "name email ownerName ownerEmail status city")
      .sort({ createdAt: -1 })
      .lean();

    const mapped = branches.map((b) => ({
      ...b,
      sourceService: "GYM_OWNER_SERVICE",
    }));

    return res.status(200).json({ success: true, data: mapped });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch owner branches" });
  }
};

const updateInternalGymStatus = async (req, res) => {
  try {
    const gym = await Gym.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if (!gym) return res.status(404).json({ success: false, message: "Gym not found" });
    return res.status(200).json({ success: true, data: gym });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to update gym status" });
  }
};

const updateInternalBranchStatus = async (req, res) => {
  try {
    const branch = await Branch.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { status: req.body.status },
      { new: true }
    );
    if (!branch) return res.status(404).json({ success: false, message: "Branch not found" });
    return res.status(200).json({ success: true, data: branch });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to update branch status" });
  }
};

const getInternalGymDetails = async (req, res) => {
  try {
    const gym = await Gym.findById(req.params.id).lean();
    if (!gym) return res.status(404).json({ success: false, message: "Gym not found" });

    const gymId = gym._id;
    const [
      branches,
      managers,
      trainers,
      staff,
      members,
      leads,
      payments,
      expenses,
      products,
      equipment,
      attendance,
    ] = await Promise.all([
      Branch.find({ gymId, isDeleted: false }).sort({ createdAt: -1 }).lean(),
      BranchManager.find({ gymId }).select("-password").sort({ createdAt: -1 }).lean(),
      Trainer.find({ gymId }).select("-password").sort({ createdAt: -1 }).lean(),
      Staff.find({ gymId }).sort({ createdAt: -1 }).lean(),
      Member.find({ gymId, isDeleted: false }).sort({ createdAt: -1 }).lean(),
      Lead.find({ gymId }).sort({ createdAt: -1 }).lean(),
      Payment.find({ gymId }).sort({ paymentDate: -1 }).lean(),
      Expense.find({ gymId }).sort({ expenseDate: -1 }).lean(),
      Product.find({ gymId }).sort({ createdAt: -1 }).lean(),
      Equipment.find({ gymId }).sort({ createdAt: -1 }).lean(),
      Attendance.find({ gymId }).sort({ timestamp: -1 }).limit(50).lean(),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        ...gym,
        sourceService: "GYM_OWNER_SERVICE",
        subscriptionPlan: gym.planName
          ? { name: gym.planName, price: gym.planPrice || 0, billingCycle: gym.billingCycle || "MONTHLY" }
          : null,
        branches,
        managers,
        trainers,
        staff,
        members,
        leads,
        payments,
        expenses,
        products,
        equipment,
        attendance,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch full gym data" });
  }
};

module.exports = {
  getPlatformOverview,
  getInternalGyms,
  getInternalGymDetails,
  getInternalBranches,
  updateInternalGymStatus,
  updateInternalBranchStatus,
};
