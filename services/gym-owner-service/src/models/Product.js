const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    gymId: { type: mongoose.Schema.Types.ObjectId, ref: "Gym", required: true, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: "Branch", required: true, index: true },
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["SUPPLEMENTS", "ACCESSORIES", "APPAREL", "BEVERAGES", "OTHER"],
      default: "SUPPLEMENTS",
    },
    price: { type: Number, required: true },
    stock: { type: Number, default: 0 },
    minStockAlert: { type: Number, default: 5 },
    sku: { type: String, default: "" },
    salesHistory: [
      {
        quantity: Number,
        totalAmount: Number,
        buyerName: String,
        soldAt: { type: Date, default: Date.now },
      },
    ],
    purchaseHistory: [
      {
        quantity: Number,
        cost: Number,
        purchasedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);
