const Member = require("../models/Member");
const Branch = require("../models/Branch");
const Attendance = require("../models/Attendance");
const Payment = require("../models/Payment");
const { emitAuditLog } = require("../services/superAdminAuditClient");

const getPlanDays = (planType, durationDays) => {
  if (durationDays) return Number(durationDays);
  switch (planType) {
    case "ANNUAL":
      return 365;
    case "HALF_YEARLY":
      return 180;
    case "QUARTERLY":
      return 90;
    case "TRIAL":
      return 7;
    default:
      return 30;
  }
};

const getMembers = async (req, res) => {
  try {
    const gymId = req.gym._id;
    const { branchId, status, search } = req.query;

    const query = { gymId, isDeleted: false };
    // Strict branch isolation for Branch Manager
    if (req.isBranchManager) {
      query.branchId = req.branchId;
    } else if (branchId) {
      query.branchId = branchId;
    }

    if (status) query.status = status;

    if (search) {
      const searchRegex = new RegExp(search, "i");
      query.$or = [{ name: searchRegex }, { email: searchRegex }, { phone: searchRegex }, { rfidTag: searchRegex }];
    }

    const members = await Member.find(query).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: members,
    });
  } catch (error) {
    console.error("Get members error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch members" });
  }
};

const createMember = async (req, res) => {
  try {
    const gymId = req.gym._id;
    const {
      name,
      email,
      phone,
      gender,
      age,
      address,
      profileImage,
      dateOfJoining,
      branchId,
      planType,
      amountPaid,
      paymentMethod,
      rfidTag,
      emergencyContact,
      assignedTrainerId,
      assignedTrainerName,
      durationDays,
    } = req.body;

    if (!name || name.trim() === "") {
      return res.status(400).json({ success: false, message: "Member name is required" });
    }

    if (!phone || phone.trim() === "") {
      return res.status(400).json({ success: false, message: "Phone number is required" });
    }

    const targetBranchId = req.isBranchManager ? req.branchId : branchId;
    if (!targetBranchId) {
      return res.status(400).json({ success: false, message: "Please select a gym branch" });
    }

    const branch = await Branch.findOne({ _id: targetBranchId, gymId, isDeleted: false });
    if (!branch) {
      return res.status(404).json({ success: false, message: "Branch not found" });
    }

    const startDate = dateOfJoining ? new Date(dateOfJoining) : new Date();
    const days = getPlanDays(planType, durationDays);
    const endDate = new Date(startDate.getTime() + days * 24 * 60 * 60 * 1000);
    const paidAmount = amountPaid !== undefined ? Number(amountPaid) : 1500;

    const member = await Member.create({
      gymId,
      branchId: branch._id,
      branchName: branch.name,
      name: name.trim(),
      email: email ? email.trim().toLowerCase() : "",
      phone: phone.trim(),
      gender: gender || "MALE",
      age: age ? Number(age) : null,
      address: address || "",
      profileImage: profileImage || "",
      dateOfJoining: startDate,
      assignedTrainerId: assignedTrainerId || null,
      assignedTrainerName: assignedTrainerName || "",
      planType: planType || "MONTHLY",
      amountPaid: paidAmount,
      rfidTag: rfidTag || `RFID-${Math.floor(100000 + Math.random() * 900000)}`,
      emergencyContact: emergencyContact || "",
      startDate,
      endDate,
      status: "ACTIVE",
      membershipHistory: [
        {
          planType: planType || "MONTHLY",
          startDate,
          endDate,
          amountPaid: paidAmount,
          paymentMethod: paymentMethod || "CASH",
          renewedAt: new Date(),
        },
      ],
    });

    if (paidAmount > 0) {
      await Payment.create({
        gymId,
        branchId: branch._id,
        memberId: member._id,
        memberName: member.name,
        planName: member.planType,
        amount: paidAmount,
        paymentMethod: paymentMethod || "CASH",
        paymentDate: new Date(),
        status: "COMPLETED",
        notes: "Initial membership registration",
      });
    }

    branch.memberCount = (branch.memberCount || 0) + 1;
    await branch.save();

    emitAuditLog({
      action: req.isBranchManager ? "MANAGER_MEMBER_REGISTERED" : "OWNER_MEMBER_REGISTERED",
      category: "USER",
      adminEmail: req.user?.email || "workspace@gymsaas.com",
      adminName: req.user?.name || (req.isBranchManager ? "Branch Manager" : "Gym Owner"),
      targetEntity: member.name,
      targetId: member._id,
      details: { branchName: branch.name, planType: member.planType, amountPaid: paidAmount },
    });

    return res.status(201).json({
      success: true,
      message: "Member registered successfully",
      data: member,
    });
  } catch (error) {
    console.error("Create member error:", error);
    return res.status(500).json({ success: false, message: "Failed to register member" });
  }
};

const updateMember = async (req, res) => {
  try {
    const { id } = req.params;
    const gymId = req.gym._id;
    const {
      name,
      email,
      phone,
      gender,
      age,
      address,
      profileImage,
      branchId,
      planType,
      status,
      amountPaid,
      rfidTag,
      emergencyContact,
      assignedTrainerId,
      assignedTrainerName,
    } = req.body;

    const query = { _id: id, gymId, isDeleted: false };
    if (req.isBranchManager) query.branchId = req.branchId;

    const member = await Member.findOne(query);
    if (!member) {
      return res.status(404).json({ success: false, message: "Member not found" });
    }

    if (name) member.name = name.trim();
    if (email !== undefined) member.email = email.trim().toLowerCase();
    if (phone) member.phone = phone.trim();
    if (gender) member.gender = gender;
    if (age !== undefined) member.age = age ? Number(age) : null;
    if (address !== undefined) member.address = address;
    if (profileImage !== undefined) member.profileImage = profileImage;
    if (planType) member.planType = planType;
    if (status) {
      member.status = status;
      member.isBlocked = status === "BLOCKED";
    }
    if (amountPaid !== undefined) member.amountPaid = Number(amountPaid);
    if (rfidTag !== undefined) member.rfidTag = rfidTag;
    if (emergencyContact !== undefined) member.emergencyContact = emergencyContact;
    if (assignedTrainerId !== undefined) member.assignedTrainerId = assignedTrainerId || null;
    if (assignedTrainerName !== undefined) member.assignedTrainerName = assignedTrainerName || "";

    if (!req.isBranchManager && branchId && branchId !== member.branchId.toString()) {
      const newBranch = await Branch.findOne({ _id: branchId, gymId, isDeleted: false });
      if (newBranch) {
        member.branchId = newBranch._id;
        member.branchName = newBranch.name;
      }
    }

    await member.save();

    return res.status(200).json({
      success: true,
      message: "Member updated successfully",
      data: member,
    });
  } catch (error) {
    console.error("Update member error:", error);
    return res.status(500).json({ success: false, message: "Failed to update member" });
  }
};

const renewMembership = async (req, res) => {
  try {
    const { id } = req.params;
    const gymId = req.gym._id;
    const { planType = "MONTHLY", amountPaid = 1500, paymentMethod = "UPI", durationDays } = req.body;

    const query = { _id: id, gymId, isDeleted: false };
    if (req.isBranchManager) query.branchId = req.branchId;

    const member = await Member.findOne(query);
    if (!member) {
      return res.status(404).json({ success: false, message: "Member not found" });
    }

    const now = new Date();
    const baseDate = member.endDate && new Date(member.endDate) > now ? new Date(member.endDate) : now;
    const days = getPlanDays(planType, durationDays);
    const newEndDate = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);

    member.planType = planType;
    member.startDate = baseDate;
    member.endDate = newEndDate;
    member.amountPaid = Number(amountPaid);
    member.status = "ACTIVE";
    member.isBlocked = false;
    member.membershipHistory = member.membershipHistory || [];
    member.membershipHistory.push({
      planType,
      startDate: baseDate,
      endDate: newEndDate,
      amountPaid: Number(amountPaid),
      paymentMethod,
      renewedAt: now,
    });

    await member.save();

    if (Number(amountPaid) > 0) {
      await Payment.create({
        gymId,
        branchId: member.branchId,
        memberId: member._id,
        memberName: member.name,
        planName: planType,
        amount: Number(amountPaid),
        paymentMethod,
        paymentDate: now,
        status: "COMPLETED",
        notes: "Membership renewal",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Membership renewed for ${member.name}`,
      data: member,
    });
  } catch (error) {
    console.error("Renew membership error:", error);
    return res.status(500).json({ success: false, message: "Failed to renew membership" });
  }
};

const toggleBlockMember = async (req, res) => {
  try {
    const { id } = req.params;
    const gymId = req.gym._id;
    const query = { _id: id, gymId, isDeleted: false };
    if (req.isBranchManager) query.branchId = req.branchId;

    const member = await Member.findOne(query);
    if (!member) {
      return res.status(404).json({ success: false, message: "Member not found" });
    }

    member.isBlocked = !member.isBlocked;
    member.status = member.isBlocked ? "BLOCKED" : "ACTIVE";
    await member.save();

    return res.status(200).json({
      success: true,
      message: member.isBlocked ? `${member.name} has been blocked` : `${member.name} has been unblocked`,
      data: member,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to update block status" });
  }
};

const deleteMember = async (req, res) => {
  try {
    const { id } = req.params;
    const query = { _id: id, gymId: req.gym._id };
    if (req.isBranchManager) query.branchId = req.branchId;

    const member = await Member.findOne(query);

    if (!member) {
      return res.status(404).json({ success: false, message: "Member not found" });
    }

    member.isDeleted = true;
    await member.save();

    return res.status(200).json({
      success: true,
      message: "Member deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to delete member" });
  }
};

const recordCheckIn = async (req, res) => {
  try {
    const { id } = req.params;
    const gymId = req.gym._id;

    const query = { _id: id, gymId, isDeleted: false };
    if (req.isBranchManager) query.branchId = req.branchId;

    const member = await Member.findOne(query);
    if (!member) {
      return res.status(404).json({ success: false, message: "Member not found" });
    }

    const attendance = await Attendance.create({
      gymId,
      branchId: member.branchId,
      branchName: member.branchName,
      memberId: member._id,
      memberName: member.name,
      timestamp: new Date(),
      type: "MANUAL",
      status: member.status === "ACTIVE" && !member.isBlocked ? "GRANTED" : "DENIED",
    });

    return res.status(200).json({
      success: true,
      message:
        member.status === "ACTIVE" && !member.isBlocked
          ? `Check-In GRANTED for ${member.name}`
          : `Check-In DENIED (${member.status})`,
      data: attendance,
    });
  } catch (error) {
    console.error("CheckIn error:", error);
    return res.status(500).json({ success: false, message: "Failed to record check-in" });
  }
};

module.exports = {
  getMembers,
  createMember,
  updateMember,
  renewMembership,
  toggleBlockMember,
  deleteMember,
  recordCheckIn,
};
