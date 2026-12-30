const mongoose = require("mongoose");

const memberSchema = new mongoose.Schema(
  {
    gymId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Gym",
      required: true,
      index: true,
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      required: true,
      index: true,
    },
    branchName: {
      type: String,
      default: "Main Branch",
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: "",
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    gender: {
      type: String,
      enum: ["MALE", "FEMALE", "OTHER"],
      default: "MALE",
    },
    age: {
      type: Number,
      default: null,
    },
    address: {
      type: String,
      default: "",
    },
    profileImage: {
      type: String,
      default: "",
    },
    dateOfJoining: {
      type: Date,
      default: Date.now,
    },
    assignedTrainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trainer",
      default: null,
    },
    assignedTrainerName: {
      type: String,
      default: "",
    },
    planType: {
      type: String,
      enum: ["MONTHLY", "QUARTERLY", "HALF_YEARLY", "ANNUAL", "VIP_PASS", "TRIAL"],
      default: "MONTHLY",
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
    status: {
      type: String,
      enum: ["ACTIVE", "EXPIRED", "FROZEN", "PENDING", "BLOCKED", "INACTIVE"],
      default: "ACTIVE",
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    amountPaid: {
      type: Number,
      default: 50,
    },
    rfidTag: {
      type: String,
      default: "",
    },
    emergencyContact: {
      type: String,
      default: "",
    },
    membershipHistory: [
      {
        planType: String,
        startDate: Date,
        endDate: Date,
        amountPaid: Number,
        paymentMethod: { type: String, default: "CASH" },
        renewedAt: { type: Date, default: Date.now },
      },
    ],
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Member", memberSchema);
