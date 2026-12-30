const bcrypt = require("bcrypt");
const Member = require("../models/Member");
const Attendance = require("../models/Attendance");
const Branch = require("../models/Branch");
const Trainer = require("../models/Trainer");
const Staff = require("../models/Staff");
const Lead = require("../models/Lead");
const Payment = require("../models/Payment");
const Expense = require("../models/Expense");
const Product = require("../models/Product");
const Equipment = require("../models/Equipment");
const { emitAuditLog } = require("../services/superAdminAuditClient");

// Helper to resolve branchId safely (strictly locked to req.branchId for BRANCH_MANAGER)
const resolveBranchId = (req) => {
  if (req.isBranchManager) return req.branchId;
  return req.query?.branchId || req.body?.branchId || null;
};

// For Gym Owner POST creation: fallback to first active branch if not explicitly specified
const resolveOrDefaultBranchId = async (req) => {
  const explicit = resolveBranchId(req);
  if (explicit) return explicit;
  if (!req.isBranchManager) {
    const firstBranch = await Branch.findOne({ gymId: req.gym._id, isDeleted: false });
    return firstBranch ? firstBranch._id : null;
  }
  return null;
};

const getBranchScope = (req) => {
  const scope = { gymId: req.gym._id };
  const branchId = resolveBranchId(req);
  if (branchId) scope.branchId = branchId;
  return scope;
};

// ==========================================
// 1. BRANCH MANAGER DASHBOARD OVERVIEW
// ==========================================
const getBranchDashboard = async (req, res) => {
  try {
    const scope = getBranchScope(req);
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const [
      members,
      todayAttendanceCount,
      allAttendance,
      trainers,
      staff,
      leads,
      payments,
      expenses,
      products,
      equipment,
    ] = await Promise.all([
      Member.find({ ...scope, isDeleted: false }).sort({ createdAt: -1 }),
      Attendance.countDocuments({ ...scope, timestamp: { $gte: startOfToday }, status: "GRANTED" }),
      Attendance.find(scope).sort({ timestamp: -1 }).limit(100),
      Trainer.find(scope).sort({ createdAt: -1 }),
      Staff.find(scope).sort({ createdAt: -1 }),
      Lead.find(scope).sort({ createdAt: -1 }),
      Payment.find(scope).sort({ paymentDate: -1 }),
      Expense.find(scope).sort({ expenseDate: -1 }),
      Product.find(scope).sort({ createdAt: -1 }),
      Equipment.find(scope).sort({ createdAt: -1 }),
    ]);

    const totalMembers = members.length;
    const activeMembers = members.filter((m) => m.status === "ACTIVE" && !m.isBlocked && (!m.endDate || new Date(m.endDate) > now)).length;
    const expiredMemberships = members.filter((m) => m.status === "EXPIRED" || (m.endDate && new Date(m.endDate) <= now)).length;
    const expiringSoonCount = members.filter((m) => m.endDate && new Date(m.endDate) > now && new Date(m.endDate) <= sevenDaysLater).length;

    const monthlyPayments = payments.filter((p) => new Date(p.paymentDate) >= startOfMonth && p.status === "COMPLETED");
    const monthlyRevenue = monthlyPayments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
    const pendingPaymentsAmount = payments
      .filter((p) => p.status === "PENDING")
      .reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
    const pendingPaymentsCount = payments.filter((p) => p.status === "PENDING").length;

    const totalTrainers = trainers.filter((t) => t.status === "ACTIVE").length;
    const newEnquiries = leads.filter((l) => l.status === "NEW" || l.status === "INTERESTED").length;
    const monthlyExpenses = expenses
      .filter((e) => new Date(e.expenseDate) >= startOfMonth)
      .reduce((acc, e) => acc + (Number(e.amount) || 0), 0);

    // Monthly Revenue & Growth Chart (Last 6 months)
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlyCharts = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const nextD = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      const rev = payments
        .filter((p) => p.status === "COMPLETED" && new Date(p.paymentDate) >= d && new Date(p.paymentDate) < nextD)
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      const newMems = members.filter((m) => new Date(m.createdAt) >= d && new Date(m.createdAt) < nextD).length;
      const exp = expenses
        .filter((e) => new Date(e.expenseDate) >= d && new Date(e.expenseDate) < nextD)
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

      monthlyCharts.push({
        month: monthNames[d.getMonth()],
        revenue: rev,
        expenses: exp,
        members: newMems,
      });
    }

    // Attendance Overview (Last 7 days)
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const attendanceOverview = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const nextD = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i + 1);
      const count = allAttendance.filter((a) => new Date(a.timestamp) >= d && new Date(a.timestamp) < nextD && a.status === "GRANTED").length;
      attendanceOverview.push({
        day: dayNames[d.getDay()],
        count,
      });
    }

    // Plan Distribution
    const planCounts = {};
    members.forEach((m) => {
      const key = m.planType || "MONTHLY";
      planCounts[key] = (planCounts[key] || 0) + 1;
    });
    const planDistribution = Object.entries(planCounts).map(([plan, count]) => ({
      plan,
      count,
      percentage: totalMembers > 0 ? Math.round((count / totalMembers) * 100) : 0,
    }));

    // Recent Activities
    const recentActivities = [
      ...members.slice(0, 3).map((m) => ({
        id: `mem-${m._id}`,
        type: "NEW_MEMBER",
        title: "New Member Registered",
        description: `${m.name} joined (${m.planType})`,
        time: m.createdAt,
      })),
      ...payments.slice(0, 3).map((p) => ({
        id: `pay-${p._id}`,
        type: "PAYMENT",
        title: p.status === "COMPLETED" ? "Payment Received" : "Payment Pending",
        description: `₹${p.amount} from ${p.memberName} (${p.paymentMethod})`,
        time: p.paymentDate || p.createdAt,
      })),
      ...leads.slice(0, 3).map((l) => ({
        id: `lead-${l._id}`,
        type: "ENQUIRY",
        title: "New Enquiry Received",
        description: `${l.name} (${l.interestedPlan}) - ${l.status}`,
        time: l.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 8);

    // Notifications
    const notifications = [];
    if (expiringSoonCount > 0) {
      notifications.push({
        id: "expiring-soon",
        type: "WARNING",
        title: `${expiringSoonCount} Membership(s) Expiring Soon`,
        message: "Follow up with members whose plans expire in the next 7 days.",
        time: now,
      });
    }
    if (pendingPaymentsCount > 0) {
      notifications.push({
        id: "pending-payments",
        type: "ALERT",
        title: `${pendingPaymentsCount} Pending Payment(s) (₹${pendingPaymentsAmount})`,
        message: "Collect pending membership dues from members.",
        time: now,
      });
    }
    const lowStockProducts = products.filter((p) => p.stock <= (p.minStockAlert || 5));
    if (lowStockProducts.length > 0) {
      notifications.push({
        id: "low-stock",
        type: "WARNING",
        title: `${lowStockProducts.length} Product(s) Low on Stock`,
        message: lowStockProducts.map((p) => `${p.name} (${p.stock} left)`).join(", "),
        time: now,
      });
    }
    const maintenanceEquip = equipment.filter((e) => e.status !== "WORKING");
    if (maintenanceEquip.length > 0) {
      notifications.push({
        id: "equip-maint",
        type: "INFO",
        title: `${maintenanceEquip.length} Equipment Needs Attention`,
        message: maintenanceEquip.map((e) => `${e.name} (${e.status})`).join(", "),
        time: now,
      });
    }
    if (newEnquiries > 0) {
      notifications.push({
        id: "new-leads",
        type: "INFO",
        title: `${newEnquiries} Active Enquiry Lead(s)`,
        message: "New and interested enquiries waiting for follow-up.",
        time: now,
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        isSubscriptionExpired: Boolean(req.isGymExpired),
        branch: req.branch || null,
        gym: { name: req.gym.name, email: req.gym.email },
        cards: {
          totalMembers,
          activeMembers,
          expiredMemberships,
          expiringSoonCount,
          todaysAttendance: todayAttendanceCount,
          monthlyRevenue,
          monthlyExpenses,
          pendingPaymentsAmount,
          pendingPaymentsCount,
          totalTrainers,
          totalStaff: staff.length,
          newEnquiries,
        },
        charts: {
          monthlyCharts,
          attendanceOverview,
          planDistribution,
        },
        recentActivities,
        notifications,
      },
    });
  } catch (error) {
    console.error("Branch dashboard error:", error);
    return res.status(500).json({ success: false, message: "Failed to load branch dashboard" });
  }
};

// ==========================================
// 2. TRAINERS CRUD
// ==========================================
const getTrainers = async (req, res) => {
  try {
    const trainers = await Trainer.find(getBranchScope(req)).select("-password").sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: trainers });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch trainers" });
  }
};

const createTrainer = async (req, res) => {
  try {
    const branchId = await resolveOrDefaultBranchId(req);
    if (!branchId) return res.status(400).json({ success: false, message: "Please create a gym branch first" });

    const branch = await Branch.findOne({ _id: branchId, gymId: req.gym._id, isDeleted: false });
    if (!branch) return res.status(404).json({ success: false, message: "Selected branch not found" });

    const payload = { ...req.body, gymId: req.gym._id, branchId: branch._id, branchName: branch.name };
    if (payload.email) {
      payload.email = payload.email.trim().toLowerCase();
      const exists = await Trainer.findOne({ email: payload.email });
      if (exists) {
        return res.status(409).json({ success: false, message: "A trainer with this email already exists" });
      }
    }
    if (payload.password && String(payload.password).trim().length >= 6) {
      payload.password = await bcrypt.hash(String(payload.password).trim(), 10);
    } else {
      delete payload.password;
    }

    const trainer = await Trainer.create(payload);
    const safeTrainer = trainer.toObject();
    delete safeTrainer.password;

    emitAuditLog({
      action: req.isBranchManager ? "MANAGER_TRAINER_ADDED" : "OWNER_TRAINER_ADDED",
      category: "USER",
      adminEmail: req.user?.email || "workspace@gymsaas.com",
      adminName: req.user?.name || "Workspace Admin",
      targetEntity: trainer.name,
      targetId: trainer._id,
      details: { branchName: branch.name, specialization: trainer.specialization },
    });

    return res.status(201).json({ success: true, message: "Trainer added successfully", data: safeTrainer });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to add trainer" });
  }
};

const updateTrainer = async (req, res) => {
  try {
    const updateData = { ...req.body };
    if (updateData.password && String(updateData.password).trim().length >= 6) {
      updateData.password = await bcrypt.hash(String(updateData.password).trim(), 10);
    } else {
      delete updateData.password;
    }

    if (!req.isBranchManager && updateData.branchId) {
      const branch = await Branch.findOne({ _id: updateData.branchId, gymId: req.gym._id, isDeleted: false });
      if (branch) updateData.branchName = branch.name;
    }

    const trainer = await Trainer.findOneAndUpdate(
      { _id: req.params.id, ...getBranchScope(req) },
      updateData,
      { new: true }
    ).select("-password");
    if (!trainer) return res.status(404).json({ success: false, message: "Trainer not found" });
    return res.status(200).json({ success: true, message: "Trainer updated", data: trainer });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to update trainer" });
  }
};

const deleteTrainer = async (req, res) => {
  try {
    const trainer = await Trainer.findOneAndDelete({ _id: req.params.id, ...getBranchScope(req) });
    if (!trainer) return res.status(404).json({ success: false, message: "Trainer not found" });
    return res.status(200).json({ success: true, message: "Trainer removed" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to remove trainer" });
  }
};

// ==========================================
// 3. STAFF CRUD + ATTENDANCE
// ==========================================
const getStaff = async (req, res) => {
  try {
    const staff = await Staff.find(getBranchScope(req)).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: staff });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch staff" });
  }
};

const createStaff = async (req, res) => {
  try {
    const branchId = await resolveOrDefaultBranchId(req);
    if (!branchId) return res.status(400).json({ success: false, message: "Please create a gym branch first" });
    // Explicitly prevent creating SUPER_ADMIN or GYM_OWNER via staff endpoint
    const allowedRoles = ["RECEPTIONIST", "ACCOUNTANT", "CLEANER", "SECURITY", "OTHER"];
    const role = allowedRoles.includes(req.body.role) ? req.body.role : "OTHER";

    const staff = await Staff.create({
      ...req.body,
      role,
      gymId: req.gym._id,
      branchId,
    });
    emitAuditLog({
      action: req.isBranchManager ? "MANAGER_STAFF_ADDED" : "OWNER_STAFF_ADDED",
      category: "USER",
      adminEmail: req.user?.email || "workspace@gymsaas.com",
      adminName: `${req.user?.name || "User"} (${req.isBranchManager ? "Branch Manager" : "Gym Owner"})`,
      targetEntity: `${staff.name} (${staff.role})`,
      targetId: staff._id,
      details: { gymName: req.gym?.name },
    });
    return res.status(201).json({ success: true, message: "Staff member added", data: staff });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to add staff" });
  }
};

const updateStaff = async (req, res) => {
  try {
    const allowedRoles = ["RECEPTIONIST", "ACCOUNTANT", "CLEANER", "SECURITY", "OTHER"];
    const updateData = { ...req.body };
    if (updateData.role && !allowedRoles.includes(updateData.role)) {
      updateData.role = "OTHER";
    }
    const staff = await Staff.findOneAndUpdate(
      { _id: req.params.id, ...getBranchScope(req) },
      updateData,
      { new: true }
    );
    if (!staff) return res.status(404).json({ success: false, message: "Staff not found" });
    return res.status(200).json({ success: true, message: "Staff updated", data: staff });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to update staff" });
  }
};

const markStaffAttendance = async (req, res) => {
  try {
    const staff = await Staff.findOne({ _id: req.params.id, ...getBranchScope(req) });
    if (!staff) return res.status(404).json({ success: false, message: "Staff not found" });

    const todayStr = new Date().toISOString().slice(0, 10);
    const status = req.body.status || "PRESENT";
    staff.attendanceRecords = staff.attendanceRecords || [];
    const existingIdx = staff.attendanceRecords.findIndex((r) => r.date === todayStr);
    if (existingIdx >= 0) {
      staff.attendanceRecords[existingIdx].status = status;
    } else {
      staff.attendanceRecords.push({
        date: todayStr,
        status,
        checkIn: req.body.checkIn || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
    }
    await staff.save();
    return res.status(200).json({ success: true, message: `Marked ${status} for ${staff.name}`, data: staff });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to mark staff attendance" });
  }
};

const deleteStaff = async (req, res) => {
  try {
    const staff = await Staff.findOneAndDelete({ _id: req.params.id, ...getBranchScope(req) });
    if (!staff) return res.status(404).json({ success: false, message: "Staff not found" });
    return res.status(200).json({ success: true, message: "Staff removed" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to delete staff" });
  }
};

// ==========================================
// 4. LEADS / ENQUIRY CRM
// ==========================================
const getLeads = async (req, res) => {
  try {
    const leads = await Lead.find(getBranchScope(req)).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: leads });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch leads" });
  }
};

const createLead = async (req, res) => {
  try {
    const branchId = await resolveOrDefaultBranchId(req);
    if (!branchId) return res.status(400).json({ success: false, message: "Please create a gym branch first" });
    const lead = await Lead.create({
      ...req.body,
      gymId: req.gym._id,
      branchId,
    });
    emitAuditLog({
      action: req.isBranchManager ? "MANAGER_LEAD_CREATED" : "OWNER_LEAD_CREATED",
      category: "SYSTEM",
      adminEmail: req.user?.email || "workspace@gymsaas.com",
      adminName: `${req.user?.name || "User"} (${req.isBranchManager ? "Branch Manager" : "Gym Owner"})`,
      targetEntity: lead.name,
      targetId: lead._id,
      details: { interestedPlan: lead.interestedPlan, gymName: req.gym?.name },
    });
    return res.status(201).json({ success: true, message: "Enquiry logged successfully", data: lead });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to create lead" });
  }
};

const updateLead = async (req, res) => {
  try {
    const lead = await Lead.findOneAndUpdate(
      { _id: req.params.id, ...getBranchScope(req) },
      req.body,
      { new: true }
    );
    if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });
    return res.status(200).json({ success: true, message: "Lead updated", data: lead });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to update lead" });
  }
};

const convertLeadToMember = async (req, res) => {
  try {
    const lead = await Lead.findOne({ _id: req.params.id, ...getBranchScope(req) });
    if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });

    const branch = await Branch.findById(lead.branchId);
    const planType = req.body.planType || lead.interestedPlan || "MONTHLY";
    const amountPaid = Number(req.body.amountPaid) || 1500;
    const days = planType === "ANNUAL" ? 365 : planType === "QUARTERLY" ? 90 : 30;
    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + days * 24 * 60 * 60 * 1000);

    const member = await Member.create({
      gymId: req.gym._id,
      branchId: lead.branchId,
      branchName: branch?.name || "Branch",
      name: lead.name,
      email: lead.email || "",
      phone: lead.phone,
      planType,
      amountPaid,
      startDate,
      endDate,
      status: "ACTIVE",
      rfidTag: `RFID-${Math.floor(100000 + Math.random() * 900000)}`,
      membershipHistory: [
        { planType, startDate, endDate, amountPaid, paymentMethod: req.body.paymentMethod || "UPI", renewedAt: startDate },
      ],
    });

    await Payment.create({
      gymId: req.gym._id,
      branchId: lead.branchId,
      memberId: member._id,
      memberName: member.name,
      planName: planType,
      amount: amountPaid,
      paymentMethod: req.body.paymentMethod || "UPI",
      status: "COMPLETED",
      notes: "Converted from enquiry lead",
    });

    lead.status = "CONVERTED";
    await lead.save();

    return res.status(200).json({
      success: true,
      message: `${lead.name} converted to active gym member!`,
      data: { lead, member },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to convert lead" });
  }
};

const deleteLead = async (req, res) => {
  try {
    const lead = await Lead.findOneAndDelete({ _id: req.params.id, ...getBranchScope(req) });
    if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });
    return res.status(200).json({ success: true, message: "Enquiry removed" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to delete lead" });
  }
};

// ==========================================
// 5. PAYMENTS & TRANSACTIONS
// ==========================================
const getPayments = async (req, res) => {
  try {
    const payments = await Payment.find(getBranchScope(req)).sort({ paymentDate: -1 });
    return res.status(200).json({ success: true, data: payments });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch payments" });
  }
};

const createPayment = async (req, res) => {
  try {
    const branchId = await resolveOrDefaultBranchId(req);
    if (!branchId) return res.status(400).json({ success: false, message: "Please create a gym branch first" });
    const payment = await Payment.create({
      ...req.body,
      gymId: req.gym._id,
      branchId,
    });
    return res.status(201).json({ success: true, message: "Payment recorded", data: payment });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to record payment" });
  }
};

const updatePaymentStatus = async (req, res) => {
  try {
    const payment = await Payment.findOneAndUpdate(
      { _id: req.params.id, ...getBranchScope(req) },
      { status: req.body.status },
      { new: true }
    );
    if (!payment) return res.status(404).json({ success: false, message: "Payment not found" });
    return res.status(200).json({ success: true, message: "Payment status updated", data: payment });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to update payment" });
  }
};

// ==========================================
// 6. EXPENSES MANAGEMENT
// ==========================================
const getExpenses = async (req, res) => {
  try {
    const expenses = await Expense.find(getBranchScope(req)).sort({ expenseDate: -1 });
    return res.status(200).json({ success: true, data: expenses });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch expenses" });
  }
};

const createExpense = async (req, res) => {
  try {
    const branchId = await resolveOrDefaultBranchId(req);
    if (!branchId) return res.status(400).json({ success: false, message: "Please create a gym branch first" });
    const expense = await Expense.create({
      ...req.body,
      gymId: req.gym._id,
      branchId,
      addedBy: req.user.name || "Branch Manager",
    });
    emitAuditLog({
      action: req.isBranchManager ? "MANAGER_EXPENSE_LOGGED" : "OWNER_EXPENSE_LOGGED",
      category: "SYSTEM",
      adminEmail: req.user?.email || "workspace@gymsaas.com",
      adminName: `${req.user?.name || "User"} (${req.isBranchManager ? "Branch Manager" : "Gym Owner"})`,
      targetEntity: `${expense.title} (₹${expense.amount})`,
      targetId: expense._id,
      details: { category: expense.category, gymName: req.gym?.name },
    });
    return res.status(201).json({ success: true, message: "Expense logged", data: expense });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to add expense" });
  }
};

const deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findOneAndDelete({ _id: req.params.id, ...getBranchScope(req) });
    if (!expense) return res.status(404).json({ success: false, message: "Expense not found" });
    return res.status(200).json({ success: true, message: "Expense deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to delete expense" });
  }
};

// ==========================================
// 7. PRODUCTS & INVENTORY
// ==========================================
const getProducts = async (req, res) => {
  try {
    const products = await Product.find(getBranchScope(req)).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: products });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch products" });
  }
};

const createProduct = async (req, res) => {
  try {
    const branchId = await resolveOrDefaultBranchId(req);
    if (!branchId) return res.status(400).json({ success: false, message: "Please create a gym branch first" });
    const product = await Product.create({
      ...req.body,
      gymId: req.gym._id,
      branchId,
    });
    return res.status(201).json({ success: true, message: "Product added to inventory", data: product });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to add product" });
  }
};

const updateProduct = async (req, res) => {
  try {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, ...getBranchScope(req) },
      req.body,
      { new: true }
    );
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    return res.status(200).json({ success: true, message: "Product updated", data: product });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to update product" });
  }
};

const recordProductSale = async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, ...getBranchScope(req) });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    const quantity = Math.max(1, Number(req.body.quantity) || 1);
    if (product.stock < quantity) {
      return res.status(400).json({ success: false, message: "Insufficient stock available" });
    }

    const totalAmount = quantity * product.price;
    product.stock -= quantity;
    product.salesHistory = product.salesHistory || [];
    product.salesHistory.push({
      quantity,
      totalAmount,
      buyerName: req.body.buyerName || "Walk-in Member",
      soldAt: new Date(),
    });
    await product.save();

    await Payment.create({
      gymId: req.gym._id,
      branchId: product.branchId,
      memberName: req.body.buyerName || "Walk-in Member",
      planName: `Product: ${product.name} (x${quantity})`,
      amount: totalAmount,
      paymentMethod: req.body.paymentMethod || "CASH",
      status: "COMPLETED",
      notes: "POS Product Sale",
    });

    return res.status(200).json({ success: true, message: `Sold ${quantity}x ${product.name}`, data: product });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to record sale" });
  }
};

const restockProduct = async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, ...getBranchScope(req) });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    const quantity = Math.max(1, Number(req.body.quantity) || 1);
    product.stock += quantity;
    product.purchaseHistory = product.purchaseHistory || [];
    product.purchaseHistory.push({
      quantity,
      cost: Number(req.body.cost) || 0,
      purchasedAt: new Date(),
    });
    await product.save();

    return res.status(200).json({ success: true, message: `Restocked +${quantity} units`, data: product });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to restock product" });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({ _id: req.params.id, ...getBranchScope(req) });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    return res.status(200).json({ success: true, message: "Product deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to delete product" });
  }
};

// ==========================================
// 8. EQUIPMENT MANAGEMENT
// ==========================================
const getEquipment = async (req, res) => {
  try {
    const equipment = await Equipment.find(getBranchScope(req)).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: equipment });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch equipment" });
  }
};

const createEquipment = async (req, res) => {
  try {
    const branchId = await resolveOrDefaultBranchId(req);
    if (!branchId) return res.status(400).json({ success: false, message: "Please create a gym branch first" });
    const item = await Equipment.create({
      ...req.body,
      gymId: req.gym._id,
      branchId,
    });
    return res.status(201).json({ success: true, message: "Equipment added", data: item });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to add equipment" });
  }
};

const updateEquipment = async (req, res) => {
  try {
    const item = await Equipment.findOneAndUpdate(
      { _id: req.params.id, ...getBranchScope(req) },
      req.body,
      { new: true }
    );
    if (!item) return res.status(404).json({ success: false, message: "Equipment not found" });
    return res.status(200).json({ success: true, message: "Equipment updated", data: item });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to update equipment" });
  }
};

const addEquipmentMaintenance = async (req, res) => {
  try {
    const item = await Equipment.findOne({ _id: req.params.id, ...getBranchScope(req) });
    if (!item) return res.status(404).json({ success: false, message: "Equipment not found" });

    item.maintenanceHistory = item.maintenanceHistory || [];
    item.maintenanceHistory.push({
      date: new Date(),
      issue: req.body.issue || "Routine Maintenance",
      cost: Number(req.body.cost) || 0,
      resolvedBy: req.body.resolvedBy || "Technician",
      notes: req.body.notes || "",
    });
    if (req.body.status) item.status = req.body.status;
    await item.save();

    return res.status(200).json({ success: true, message: "Maintenance log recorded", data: item });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to log maintenance" });
  }
};

const deleteEquipment = async (req, res) => {
  try {
    const item = await Equipment.findOneAndDelete({ _id: req.params.id, ...getBranchScope(req) });
    if (!item) return res.status(404).json({ success: false, message: "Equipment not found" });
    return res.status(200).json({ success: true, message: "Equipment removed" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to delete equipment" });
  }
};

// ==========================================
// 9. BRANCH SETTINGS (LIMITED TO OWN BRANCH)
// ==========================================
const getBranchSettings = async (req, res) => {
  try {
    const branchId = resolveBranchId(req);
    if (!branchId) return res.status(400).json({ success: false, message: "Branch ID required" });
    const branch = await Branch.findOne({ _id: branchId, gymId: req.gym._id, isDeleted: false });
    if (!branch) return res.status(404).json({ success: false, message: "Branch not found" });
    return res.status(200).json({ success: true, data: branch });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch branch settings" });
  }
};

const updateBranchSettings = async (req, res) => {
  try {
    const branchId = resolveBranchId(req);
    if (!branchId) return res.status(400).json({ success: false, message: "Branch ID required" });

    const { phone, email, address, openingTime, closingTime, workingDays, gymRules } = req.body;
    const branch = await Branch.findOne({ _id: branchId, gymId: req.gym._id, isDeleted: false });
    if (!branch) return res.status(404).json({ success: false, message: "Branch not found" });

    if (phone !== undefined) branch.phone = phone;
    if (email !== undefined) branch.email = email;
    if (address !== undefined) branch.address = address;
    if (openingTime !== undefined) branch.openingTime = openingTime;
    if (closingTime !== undefined) branch.closingTime = closingTime;
    if (workingDays !== undefined) branch.workingDays = workingDays;
    if (gymRules !== undefined) branch.gymRules = gymRules;

    await branch.save();
    return res.status(200).json({ success: true, message: "Branch settings updated successfully", data: branch });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to update branch settings" });
  }
};

module.exports = {
  getBranchDashboard,
  getTrainers,
  createTrainer,
  updateTrainer,
  deleteTrainer,
  getStaff,
  createStaff,
  updateStaff,
  markStaffAttendance,
  deleteStaff,
  getLeads,
  createLead,
  updateLead,
  convertLeadToMember,
  deleteLead,
  getPayments,
  createPayment,
  updatePaymentStatus,
  getExpenses,
  createExpense,
  deleteExpense,
  getProducts,
  createProduct,
  updateProduct,
  recordProductSale,
  restockProduct,
  deleteProduct,
  getEquipment,
  createEquipment,
  updateEquipment,
  addEquipmentMaintenance,
  deleteEquipment,
  getBranchSettings,
  updateBranchSettings,
};
