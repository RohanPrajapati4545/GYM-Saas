const mongoose = require("mongoose");

const leadSchema = new mongoose.Schema(
  {
    gymId: { type: mongoose.Schema.Types.ObjectId, ref: "Gym", required: true, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: "Branch", required: true, index: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true, default: "" },
    interestedPlan: { type: String, default: "MONTHLY" },
    enquiryDate: { type: Date, default: Date.now },
    followUpDate: { type: Date, default: null },
    assignedStaff: { type: String, default: "Branch Manager" },
    notes: { type: String, default: "" },
    status: {
      type: String,
      enum: ["NEW", "CONTACTED", "INTERESTED", "CONVERTED", "LOST"],
      default: "NEW",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Lead", leadSchema);
