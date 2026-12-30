const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      default: "",
    },
    password: {
      type: String,
      required: [
        function () {
          return this.authProvider === "LOCAL" || !this.authProvider;
        },
        "Password is required",
      ],
      default: null,
    },
    authProvider: {
      type: String,
      enum: ["LOCAL", "GOOGLE", "GITHUB"],
      default: "LOCAL",
    },
    oauthId: {
      type: String,
      default: null,
      index: true,
    },
    avatar: {
      type: String,
      default: "",
    },
    role: {
      type: String,
      enum: ["SUPER_ADMIN", "GYM_OWNER", "BRANCH_MANAGER", "STAFF", "TRAINER", "MEMBER", "CUSTOMER", "RECEPTIONIST"],
      default: "GYM_OWNER",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);
