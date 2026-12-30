const Attendance = require("../models/Attendance");
const Member = require("../models/Member");

const getAttendanceLogs = async (req, res) => {
  try {
    const gymId = req.gym._id;
    const { branchId, limit = 100 } = req.query;

    const query = { gymId };
    if (req.isBranchManager) {
      query.branchId = req.branchId;
    } else if (branchId) {
      query.branchId = branchId;
    }

    const logs = await Attendance.find(query)
      .sort({ timestamp: -1 })
      .limit(Number(limit));

    return res.status(200).json({
      success: true,
      data: logs,
    });
  } catch (error) {
    console.error("Get attendance error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch attendance logs" });
  }
};

const recordDirectCheckIn = async (req, res) => {
  try {
    const gymId = req.gym._id;
    const { memberId, rfidTag, branchId, type } = req.body;

    const query = { gymId, isDeleted: false };
    if (req.isBranchManager) query.branchId = req.branchId;

    let member;
    if (memberId) {
      member = await Member.findOne({ ...query, _id: memberId });
    } else if (rfidTag) {
      member = await Member.findOne({ ...query, rfidTag });
    }

    if (!member) {
      return res.status(404).json({ success: false, message: "Member card / RFID tag not recognized in this branch" });
    }

    const attendance = await Attendance.create({
      gymId,
      branchId: req.isBranchManager ? req.branchId : branchId || member.branchId,
      branchName: member.branchName,
      memberId: member._id,
      memberName: member.name,
      timestamp: new Date(),
      type: type || (rfidTag ? "RFID_GATE" : "MANUAL"),
      status: member.status === "ACTIVE" && !member.isBlocked ? "GRANTED" : "DENIED",
    });

    return res.status(201).json({
      success: true,
      message:
        member.status === "ACTIVE" && !member.isBlocked
          ? `Access GRANTED for ${member.name}`
          : `Access DENIED (${member.status})`,
      data: attendance,
    });
  } catch (error) {
    console.error("Record direct check-in error:", error);
    return res.status(500).json({ success: false, message: "Failed to record check-in" });
  }
};

const recordCheckOut = async (req, res) => {
  try {
    const { id } = req.params;
    const gymId = req.gym._id;
    const query = { _id: id, gymId };
    if (req.isBranchManager) query.branchId = req.branchId;

    const log = await Attendance.findOne(query);
    if (!log) {
      return res.status(404).json({ success: false, message: "Attendance record not found" });
    }

    log.checkOutTime = new Date();
    await log.save();

    return res.status(200).json({
      success: true,
      message: `Check-out recorded for ${log.memberName}`,
      data: log,
    });
  } catch (error) {
    console.error("Check-out error:", error);
    return res.status(500).json({ success: false, message: "Failed to record check-out" });
  }
};

module.exports = {
  getAttendanceLogs,
  recordDirectCheckIn,
  recordCheckOut,
};
