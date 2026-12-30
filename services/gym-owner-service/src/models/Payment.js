const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    gymId: { type: mongoose.Schema.Types.ObjectId, ref: "Gym", required: true, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: "Branch", required: true, index: true },
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "Member", default: null },
    memberName: { type: String, required: true, trim: true },
    planName: { type: String, default: "MONTHLY" },
    amount: { type: Number, required: true },
    paymentMethod: {
      type: String,
      enum: ["CASH", "UPI", "CARD", "ONLINE"],
      default: "UPI",
    },
    transactionId: { type: String, default: () => `TXN-${Date.now().toString().slice(-6)}` },
    paymentDate: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ["COMPLETED", "PENDING", "FAILED", "REFUNDED"],
      default: "COMPLETED",
    },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Payment", paymentSchema);
