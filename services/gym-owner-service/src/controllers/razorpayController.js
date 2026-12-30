const crypto = require("crypto");
const Gym = require("../models/Gym");
const Payment = require("../models/Payment");
const Branch = require("../models/Branch");
const { emitAuditLog } = require("../services/superAdminAuditClient");

const getRazorpayConfig = (req, res) => {
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
  return res.status(200).json({
    success: true,
    isConfigured: Boolean(keyId && keySecret),
    keyId,
  });
};

const createRazorpayOrder = async (req, res) => {
  try {
    const { amount, planName, billingCycle = "MONTHLY", maxBranches = 1, maxMembers = 500 } = req.body;
    const numericAmount = Number(amount);

    if (!numericAmount || numericAmount <= 0) {
      return res.status(400).json({ success: false, message: "Valid payment amount is required" });
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (keyId && keySecret) {
      const authHeader = "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const rzpResponse = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: authHeader,
        },
        body: JSON.stringify({
          amount: Math.round(numericAmount * 100), // Razorpay uses paise
          currency: "INR",
          receipt: `gym_${req.gym._id.toString().slice(-6)}_${Date.now()}`,
          notes: {
            gymId: req.gym._id.toString(),
            planName: planName || "Subscription Plan",
            billingCycle,
            maxBranches: String(maxBranches),
            maxMembers: String(maxMembers),
          },
        }),
      });

      const orderData = await rzpResponse.json();
      if (!rzpResponse.ok) {
        return res.status(rzpResponse.status).json({
          success: false,
          message: orderData?.error?.description || "Failed to create Razorpay order",
        });
      }

      return res.status(200).json({
        success: true,
        mode: "LIVE",
        keyId,
        order: orderData,
      });
    }

    // Fallback when Razorpay keys are not yet added to .env
    return res.status(200).json({
      success: true,
      mode: "TEST_SIMULATION",
      keyId: "",
      order: {
        id: `order_sim_${Date.now()}`,
        amount: Math.round(numericAmount * 100),
        currency: "INR",
        status: "created",
      },
      message: "Razorpay keys not configured in .env; running in simulated test checkout mode.",
    });
  } catch (error) {
    console.error("Create Razorpay order error:", error);
    return res.status(500).json({ success: false, message: "Failed to initiate Razorpay payment" });
  }
};

const verifyRazorpayPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      planName,
      maxBranches,
      maxMembers,
      billingCycle = "MONTHLY",
      price = 0,
      mode = "LIVE",
    } = req.body;

    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (mode === "LIVE" && keySecret) {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({ success: false, message: "Missing Razorpay verification fields" });
      }

      const generatedSignature = crypto
        .createHmac("sha256", keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");

      if (generatedSignature !== razorpay_signature) {
        return res.status(400).json({ success: false, message: "Invalid Razorpay payment signature" });
      }
    }

    const gym = await Gym.findById(req.gym._id);
    if (!gym) {
      return res.status(404).json({ success: false, message: "Gym not found" });
    }

    const now = new Date();
    const isYearly = String(billingCycle).toUpperCase() === "YEARLY";
    const days = isYearly ? 365 : 30;

    gym.planName = planName || gym.planName;
    if (maxBranches) gym.maxBranches = Number(maxBranches);
    if (maxMembers) gym.maxMembers = Number(maxMembers);
    gym.planPrice = Number(price) || 0;
    gym.billingCycle = isYearly ? "YEARLY" : "MONTHLY";
    gym.planType = "SUBSCRIPTION";
    gym.isTrial = false;
    gym.trialDays = 0;
    gym.planStartDate = now;
    gym.planEndDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    gym.subscriptionStatus = "ACTIVE";

    await gym.save();

    emitAuditLog({
      action: "RAZORPAY_PLAN_ACTIVATED",
      category: "PLAN",
      adminEmail: req.user?.email || gym.email,
      adminName: req.user?.name || gym.ownerName || "Gym Owner",
      targetEntity: `${gym.name || "Gym"} - ${gym.planName}`,
      targetId: gym._id,
      details: { price: gym.planPrice, billingCycle: gym.billingCycle, paymentId: razorpay_payment_id },
    });

    // Log transaction in Payments if gym has a branch
    const primaryBranch = await Branch.findOne({ gymId: gym._id, isDeleted: false });
    if (primaryBranch) {
      await Payment.create({
        gymId: gym._id,
        branchId: primaryBranch._id,
        memberName: gym.ownerName || gym.name || "Gym Owner",
        planName: `SaaS Plan: ${gym.planName}`,
        amount: Number(price) || 0,
        paymentMethod: "ONLINE",
        transactionId: razorpay_payment_id || `RZP-${Date.now()}`,
        status: "COMPLETED",
        notes: `Razorpay Order: ${razorpay_order_id || "SIMULATED"}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Payment verified! ${gym.planName} is now active.`,
      data: gym,
    });
  } catch (error) {
    console.error("Verify Razorpay payment error:", error);
    return res.status(500).json({ success: false, message: "Failed to verify Razorpay payment" });
  }
};

module.exports = {
  getRazorpayConfig,
  createRazorpayOrder,
  verifyRazorpayPayment,
};
