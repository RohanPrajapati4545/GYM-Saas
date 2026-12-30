const mongoose = require("mongoose");

const equipmentSchema = new mongoose.Schema(
  {
    gymId: { type: mongoose.Schema.Types.ObjectId, ref: "Gym", required: true, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: "Branch", required: true, index: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, default: "Cardio / Strength" },
    brand: { type: String, default: "" },
    purchaseDate: { type: Date, default: Date.now },
    warrantyExpiry: { type: Date, default: null },
    status: {
      type: String,
      enum: ["WORKING", "MAINTENANCE", "OUT_OF_ORDER"],
      default: "WORKING",
    },
    maintenanceHistory: [
      {
        date: { type: Date, default: Date.now },
        issue: String,
        cost: { type: Number, default: 0 },
        resolvedBy: String,
        notes: String,
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Equipment", equipmentSchema);
