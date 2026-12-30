const express = require("express");
const router = express.Router();
const { authenticate, ensureGymContext, requireActiveSubscription } = require("../middleware/auth");
const {
  getBranchDashboard,
  getTrainers,
  createTrainer,
  updateTrainer,
  deleteTrainer,
  getStaff,
  createStaff,
  updateStaff,
  markStaffAttendance,
  deleteStaff,
  getLeads,
  createLead,
  updateLead,
  convertLeadToMember,
  deleteLead,
  getPayments,
  createPayment,
  updatePaymentStatus,
  getExpenses,
  createExpense,
  deleteExpense,
  getProducts,
  createProduct,
  updateProduct,
  recordProductSale,
  restockProduct,
  deleteProduct,
  getEquipment,
  createEquipment,
  updateEquipment,
  addEquipmentMaintenance,
  deleteEquipment,
  getBranchSettings,
  updateBranchSettings,
} = require("../controllers/branchOpsController");

router.use(authenticate);
router.use(ensureGymContext);

router.get("/dashboard", getBranchDashboard);
router.use(requireActiveSubscription);

router.get("/trainers", getTrainers);
router.post("/trainers", createTrainer);
router.put("/trainers/:id", updateTrainer);
router.delete("/trainers/:id", deleteTrainer);

router.get("/staff", getStaff);
router.post("/staff", createStaff);
router.put("/staff/:id", updateStaff);
router.post("/staff/:id/attendance", markStaffAttendance);
router.delete("/staff/:id", deleteStaff);

router.get("/leads", getLeads);
router.post("/leads", createLead);
router.put("/leads/:id", updateLead);
router.post("/leads/:id/convert", convertLeadToMember);
router.delete("/leads/:id", deleteLead);

router.get("/payments", getPayments);
router.post("/payments", createPayment);
router.patch("/payments/:id/status", updatePaymentStatus);

router.get("/expenses", getExpenses);
router.post("/expenses", createExpense);
router.delete("/expenses/:id", deleteExpense);

router.get("/products", getProducts);
router.post("/products", createProduct);
router.put("/products/:id", updateProduct);
router.post("/products/:id/sale", recordProductSale);
router.post("/products/:id/restock", restockProduct);
router.delete("/products/:id", deleteProduct);

router.get("/equipment", getEquipment);
router.post("/equipment", createEquipment);
router.put("/equipment/:id", updateEquipment);
router.post("/equipment/:id/maintenance", addEquipmentMaintenance);
router.delete("/equipment/:id", deleteEquipment);

router.get("/settings", getBranchSettings);
router.put("/settings", updateBranchSettings);

module.exports = router;
