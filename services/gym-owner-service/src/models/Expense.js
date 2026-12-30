const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema(
  {
    gymId: { type: mongoose.Schema.Types.ObjectId, ref: "Gym", required: true, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: "Branch", required: true, index: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["ELECTRICITY", "EQUIPMENT_REPAIR", "CLEANING", "MAINTENANCE", "STAFF", "RENT", "OTHER"],
      default: "OTHER",
    },
    amount: { type: Number, required: true },
    expenseDate: { type: Date, default: Date.now },
    notes: { type: String, default: "" },
    addedBy: { type: String, default: "Branch Manager" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Expense", expenseSchema);
