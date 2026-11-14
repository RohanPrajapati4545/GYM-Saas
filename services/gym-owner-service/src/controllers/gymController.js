const Gym = require("../models/Gym");

const getGymProfile = async (req, res) => {
  try {
    const gym = await Gym.findById(req.gym._id);
    if (!gym) {
      return res.status(404).json({ success: false, message: "Gym not found" });
    }

    const now = new Date();
    let isExpired = false;
    let daysLeft = 0;

    if (gym.planEndDate) {
      const diffMs = new Date(gym.planEndDate) - now;
      daysLeft = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
      if (diffMs <= 0) {
        isExpired = true;
        if (gym.subscriptionStatus !== "EXPIRED") {
          gym.subscriptionStatus = "EXPIRED";
          await gym.save();
        }
      }
    }

    const gymData = gym.toObject();
    gymData.isExpired = isExpired;
    gymData.daysLeft = daysLeft;

    return res.status(200).json({
      success: true,
      data: gymData,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch gym profile" });
  }
};

const updateGymProfile = async (req, res) => {
  try {
    const { name, email, phone, logo, address, city, state, country, pincode, ownerName, ownerPhone, ownerEmail, facilityType, operatingHours } = req.body;

    const gym = await Gym.findById(req.gym._id);
    if (!gym) {
      return res.status(404).json({ success: false, message: "Gym not found" });
    }

    if (name) gym.name = name;
    if (email) gym.email = email;
    if (phone !== undefined) gym.phone = phone;
    if (logo !== undefined) gym.logo = logo;
    if (address !== undefined) gym.address = address;
    if (city !== undefined) gym.city = city;
    if (state !== undefined) gym.state = state;
    if (country !== undefined) gym.country = country;
    if (pincode !== undefined) gym.pincode = pincode;
    if (ownerName !== undefined) gym.ownerName = ownerName;
    if (ownerPhone !== undefined) gym.ownerPhone = ownerPhone;
    if (ownerEmail !== undefined) gym.ownerEmail = ownerEmail;
    if (facilityType !== undefined) gym.facilityType = facilityType;
    if (operatingHours !== undefined) gym.operatingHours = operatingHours;
    gym.isConfigured = true;

    await gym.save();

    return res.status(200).json({
      success: true,
      message: "Gym profile updated successfully",
      data: gym,
    });
  } catch (error) {
    console.error("Update gym profile error:", error);
    return res.status(500).json({ success: false, message: "Failed to update gym profile" });
  }
};

const selectSubscriptionPlan = async (req, res) => {
  try {
    const { planName, maxBranches, maxMembers, billingCycle, price, isTrial, trialDays, planType } = req.body;
    const gym = await Gym.findById(req.gym._id);
    if (!gym) {
      return res.status(404).json({ success: false, message: "Gym not found" });
    }

    const isTrialPlan =
      Boolean(isTrial) ||
      (planName && planName.toLowerCase().includes("trial")) ||
      planType === "TRIAL" ||
      billingCycle === "TRIAL";

    if (planName) gym.planName = planName;
    gym.maxBranches = maxBranches ? Number(maxBranches) : (isTrialPlan ? 1 : gym.maxBranches);
    gym.maxMembers = maxMembers ? Number(maxMembers) : (isTrialPlan ? 500 : gym.maxMembers);
    gym.planPrice = isTrialPlan ? 0 : Number(price) || 0;
    gym.billingCycle = billingCycle ? billingCycle.toUpperCase() : (isTrialPlan ? "TRIAL" : "MONTHLY");

    const now = new Date();
    gym.planStartDate = now;

    if (isTrialPlan) {
      const days = Number(trialDays) || 7;
      gym.planType = "TRIAL";
      gym.isTrial = true;
      gym.trialDays = days;
      gym.planEndDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
      gym.subscriptionStatus = "TRIAL";
      gym.status = "ACTIVE";
    } else {
      gym.planType = planType || "SUBSCRIPTION";
      gym.isTrial = false;
      const isYearly = gym.billingCycle === "YEARLY" || gym.billingCycle === "ANNUAL";
      gym.planEndDate = isYearly
        ? new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000)
        : new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      gym.subscriptionStatus = "ACTIVE";
      gym.status = "ACTIVE";
    }

    await gym.save();

    return res.status(200).json({
      success: true,
      message: `${gym.planName} activated successfully!`,
      data: gym,
    });
  } catch (error) {
    console.error("Select plan error:", error);
    return res.status(500).json({ success: false, message: "Failed to activate subscription plan" });
  }
};

module.exports = {
  getGymProfile,
  updateGymProfile,
  selectSubscriptionPlan,
};
