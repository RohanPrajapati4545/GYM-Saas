const Plan = require("../models/Plan");
const { logActivity } = require("./auditLogController");

const getPlans = async (req, res) => {
  try {
    const { isActive, billingCycle } = req.query;
    const query = {};

    if (isActive !== undefined && isActive !== "ALL") {
      query.isActive = isActive === "true" || isActive === true;
    }

    if (billingCycle && billingCycle !== "ALL") {
      query.billingCycle = billingCycle;
    }

    const plans = await Plan.find(query).sort("price");
    return res.status(200).json({ success: true, data: plans });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch plans" });
  }
};

const getPlanById = async (req, res) => {
  try {
    const plan = await Plan.findById(req.params.id);
    if (!plan) {
      return res.status(404).json({ message: "Plan not found" });
    }
    return res.status(200).json({ success: true, data: plan });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch plan" });
  }
};

const createPlan = async (req, res) => {
  try {
    const { name, description, price, yearlyPrice, tagline, billingCycle, duration, features, maxBranches, maxMembers, isPopular, isActive, planType, trialDays, isTrial } = req.body;

    if (!name || price === undefined) {
      return res.status(400).json({ message: "Plan name and price are required" });
    }

    const calculatedIsTrial = Boolean(isTrial) || planType === "TRIAL" || name.toLowerCase().includes("trial");

    const plan = new Plan({
      name: name.trim(),
      description: description || "",
      tagline: tagline ? tagline.trim() : (calculatedIsTrial ? "7 DAYS FREE TRIAL" : ""),
      price: calculatedIsTrial ? 0 : Number(price),
      yearlyPrice: calculatedIsTrial ? 0 : (yearlyPrice !== undefined ? Number(yearlyPrice) : Math.round(Number(price) * 0.8)),
      planType: planType || (calculatedIsTrial ? "TRIAL" : "SUBSCRIPTION"),
      billingCycle: calculatedIsTrial ? "TRIAL" : (billingCycle || "MONTHLY"),
      duration: Number(duration) || 1,
      trialDays: Number(trialDays) || 7,
      isTrial: calculatedIsTrial,
      features: Array.isArray(features) ? features : (typeof features === "string" ? features.split(",").map(s => s.trim()) : []),
      maxBranches: Number(maxBranches) || 1,
      maxMembers: Number(maxMembers) || 100,
      isPopular: Boolean(isPopular),
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    await plan.save();

    await logActivity({
      action: "PLAN_CREATED",
      category: "PLAN",
      adminEmail: req.admin?.email || "admin@gymsaas.com",
      adminName: req.admin?.name || "Master Super Admin",
      targetEntity: plan.name,
      targetId: plan._id,
      details: { price: plan.price, billingCycle: plan.billingCycle },
      status: "SUCCESS",
    });

    return res.status(201).json({
      success: true,
      message: "Subscription plan created successfully",
      data: plan,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to create plan" });
  }
};

const updatePlan = async (req, res) => {
  try {
    if (req.body.features && typeof req.body.features === "string") {
      req.body.features = req.body.features.split(",").map(s => s.trim());
    }

    const plan = await Plan.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!plan) {
      return res.status(404).json({ message: "Plan not found" });
    }

    await logActivity({
      action: "PLAN_UPDATED",
      category: "PLAN",
      adminEmail: req.admin?.email || "admin@gymsaas.com",
      adminName: req.admin?.name || "Master Super Admin",
      targetEntity: plan.name,
      targetId: plan._id,
      details: { price: plan.price, isActive: plan.isActive },
      status: "SUCCESS",
    });

    return res.status(200).json({
      success: true,
      message: "Plan updated successfully",
      data: plan,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update plan" });
  }
};

const updatePlanStatus = async (req, res) => {
  try {
    const { isActive } = req.body;
    const plan = await Plan.findByIdAndUpdate(
      req.params.id,
      { isActive: Boolean(isActive) },
      { new: true }
    );

    if (!plan) {
      return res.status(404).json({ message: "Plan not found" });
    }

    await logActivity({
      action: "PLAN_UPDATED",
      category: "PLAN",
      adminEmail: req.admin?.email || "admin@gymsaas.com",
      adminName: req.admin?.name || "Master Super Admin",
      targetEntity: plan.name,
      targetId: plan._id,
      details: { price: plan.price, isActive: plan.isActive },
      status: "SUCCESS",
    });

    return res.status(200).json({
      success: true,
      message: `Plan status updated`,
      data: plan,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update plan status" });
  }
};

const deletePlan = async (req, res) => {
  try {
    const plan = await Plan.findByIdAndDelete(req.params.id);
    if (!plan) {
      return res.status(404).json({ message: "Plan not found" });
    }

    await logActivity({
      action: "PLAN_DELETED",
      category: "PLAN",
      adminEmail: req.admin?.email || "admin@gymsaas.com",
      adminName: req.admin?.name || "Master Super Admin",
      targetEntity: plan.name,
      targetId: plan._id,
      details: { deletedAt: new Date().toISOString() },
      status: "WARNING",
    });

    return res.status(200).json({
      success: true,
      message: "Plan deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete plan" });
  }
};

module.exports = {
  getPlans,
  getPlanById,
  createPlan,
  updatePlan,
  updatePlanStatus,
  deletePlan,
};
