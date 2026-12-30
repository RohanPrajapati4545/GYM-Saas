const Gym = require("../models/Gym");
const Branch = require("../models/Branch");
const Plan = require("../models/Plan");
const Inquiry = require("../models/Inquiry");
const authServiceClient = require("../services/authServiceClient");
const gymOwnerServiceClient = require("../services/gymOwnerServiceClient");

const getDashboardStats = async (req, res) => {
  try {
    const [
      localTotalGyms,
      localActiveGyms,
      localInactiveGyms,
      localTotalBranches,
      totalPlans,
      totalInquiries,
      localRecentGyms,
      recentInquiries,
      userStats,
      recentUsersResponse,
      ownerOverview,
    ] = await Promise.all([
      Gym.countDocuments({ isDeleted: false }),
      Gym.countDocuments({ status: "ACTIVE", isDeleted: false }),
      Gym.countDocuments({ status: { $ne: "ACTIVE" }, isDeleted: false }),
      Branch.countDocuments({ isDeleted: false }),
      Plan.countDocuments({ isActive: true }),
      Inquiry.countDocuments(),
      Gym.find({ isDeleted: false }).sort("-createdAt").limit(5).select("name email status createdAt"),
      Inquiry.find().sort("-createdAt").limit(5).select("name email phone company status createdAt"),
      authServiceClient.getUserStats(),
      authServiceClient.getUsers({ page: 1, limit: 5, sort: "-createdAt" }).catch(() => ({ data: [] })),
      gymOwnerServiceClient.getOverview(),
    ]);

    const ownerCounts = ownerOverview?.counts || {};
    const ownerRecentGyms = ownerOverview?.recentGyms || [];

    const mergedRecentGyms = [...ownerRecentGyms, ...localRecentGyms]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 6);

    return res.status(200).json({
      success: true,
      data: {
        counts: {
          totalGyms: localTotalGyms + (ownerCounts.totalGyms || 0),
          activeGyms: localActiveGyms + (ownerCounts.activeGyms || 0),
          inactiveGyms: localInactiveGyms + (ownerCounts.inactiveGyms || 0),
          totalBranches: localTotalBranches + (ownerCounts.totalBranches || 0),
          totalUsers: userStats.totalUsers || 0,
          totalGymOwners: userStats.totalGymOwners || 0,
          totalBranchManagers: (userStats.totalBranchManagers || 0) + (ownerCounts.totalBranchManagers || 0),
          totalTrainers: ownerCounts.totalTrainers || 0,
          totalMembers: ownerCounts.totalMembers || 0,
          totalRevenue: ownerCounts.totalRevenue || 0,
          totalCustomers: (userStats.totalCustomers || 0) + (ownerCounts.totalMembers || 0),
          totalPlans,
          totalInquiries,
        },
        recent: {
          gyms: mergedRecentGyms,
          inquiries: recentInquiries,
          users: recentUsersResponse?.data || [],
        },
        servicesStatus: {
          authService: userStats.error ? "OFFLINE" : "HEALTHY",
          gymOwnerService: ownerOverview ? "HEALTHY" : "OFFLINE",
          paymentService: "RAZORPAY_READY",
          attendanceService: "HEALTHY",
        },
      },
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch dashboard statistics" });
  }
};

module.exports = {
  getDashboardStats,
};
