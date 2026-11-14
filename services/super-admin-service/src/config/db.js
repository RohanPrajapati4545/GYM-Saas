const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || process.env.MONGO_URL || "mongodb+srv://RK-prajapati:jVVTAYIC2EyaGIJW@cluster0.bitnsbv.mongodb.net/Project4?appName=Cluster0";
    const conn = await mongoose.connect(mongoUri);
    console.log(`Super Admin MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error("Super Admin MongoDB connection error:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
