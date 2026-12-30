require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const dashboardRoutes = require("./routes/dashboardRoutes");
const gymRoutes = require("./routes/gymRoutes");
const branchRoutes = require("./routes/branchRoutes");
const branchManagerRoutes = require("./routes/branchManagerRoutes");
const branchManagerAuthRoutes = require("./routes/branchManagerAuthRoutes");
const trainerAuthRoutes = require("./routes/trainerAuthRoutes");
const razorpayRoutes = require("./routes/razorpayRoutes");
const internalSyncRoutes = require("./routes/internalSyncRoutes");
const branchOpsRoutes = require("./routes/branchOpsRoutes");
const memberRoutes = require("./routes/memberRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");

const app = express();

app.use(cors());
app.use(express.json());

// Health route
app.get("/health", (req, res) => {
  res.status(200).json({ status: "UP", service: "gym-owner-service" });
});

// Register routes
app.use("/api/owner/dashboard", dashboardRoutes);
app.use("/api/owner/gym", gymRoutes);
app.use("/api/owner/branches", branchRoutes);
app.use("/api/owner/branch-managers", branchManagerRoutes);
app.use("/api/owner/manager-auth", branchManagerAuthRoutes);
app.use("/api/owner/trainer-auth", trainerAuthRoutes);
app.use("/api/owner/payments/razorpay", razorpayRoutes);
app.use("/api/owner/internal", internalSyncRoutes);
app.use("/api/owner/branch-ops", branchOpsRoutes);
app.use("/api/owner/members", memberRoutes);
app.use("/api/owner/attendance", attendanceRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error("Gym Owner Service Error:", err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

const PORT = process.env.PORT || 5003;
const MONGO_URI = process.env.MONGO_URI || process.env.MONGO_URL || "mongodb+srv://RK-prajapati:jVVTAYIC2EyaGIJW@cluster0.bitnsbv.mongodb.net/gym-owner-DB?appName=Cluster0";

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log(`Connected to Gym Owner MongoDB on ${MONGO_URI}`);
    app.listen(PORT, () => {
      console.log(`Gym Owner Service running on port ${PORT}`); // Server listening
    });
  })
  .catch((err) => {
    console.error("Failed to connect to MongoDB:", err);
    process.exit(1);
  });

module.exports = app;
