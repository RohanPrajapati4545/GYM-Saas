const mongoose = require("mongoose");

const staffSchema = new mongoose.Schema(
  {
    gymId: { type: mongoose.Schema.Types.ObjectId, ref: "Gym", required: true, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: "Branch", required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true, default: "" },
    phone: { type: String, required: true, trim: true },
    role: {
      type: String,
      enum: ["RECEPTIONIST", "ACCOUNTANT", "CLEANER", "SECURITY", "OTHER"],
      default: "RECEPTIONIST",
    },
    salary: { type: Number, default: 15000 },
    joiningDate: { type: Date, default: Date.now },
    shift: { type: String, default: "08:00 AM - 05:00 PM" },
    status: { type: String, enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE" },
    attendanceRecords: [
      {
        date: { type: String, required: true },
        status: { type: String, enum: ["PRESENT", "ABSENT", "HALF_DAY"], default: "PRESENT" },
        checkIn: { type: String, default: "08:00 AM" },
        checkOut: { type: String, default: "05:00 PM" },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Staff", staffSchema);
