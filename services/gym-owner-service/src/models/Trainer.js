const mongoose = require("mongoose");

const trainerSchema = new mongoose.Schema(
  {
    gymId: { type: mongoose.Schema.Types.ObjectId, ref: "Gym", required: true, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: "Branch", required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true, default: "" },
    phone: { type: String, required: true, trim: true },
    specialization: { type: String, default: "Strength & Conditioning" },
    experience: { type: String, default: "2 Years" },
    salary: { type: Number, default: 25000 },
    joiningDate: { type: Date, default: Date.now },
    availability: { type: String, default: "06:00 AM - 02:00 PM" },
    schedule: { type: String, default: "Mon - Sat (Morning & Evening Batches)" },
    rating: { type: Number, default: 4.8 },
    status: { type: String, enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Trainer", trainerSchema);
