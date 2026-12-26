const express = require("express");
const router = express.Router();

const {
    getInventory,
    getMotorcycleById,
    getAllInventory,
    createMotorcycle,
    updateMotorcycle,
    updateMotorcycleStatus
} = require("../controllers/inventoryController");

const {
    authenticateToken,
    authorizeRole
} = require("../middleware/authMiddleware");

const adminOnly = [authenticateToken, authorizeRole("Admin")];

// Admin routes (must come before "/:id" so "admin" is not read as an ID)
router.get("/admin/all", adminOnly, getAllInventory);
router.post("/", adminOnly, createMotorcycle);
router.put("/:id", adminOnly, updateMotorcycle);
router.patch("/:id/status", adminOnly, updateMotorcycleStatus);

// Public routes
router.get("/", getInventory);
router.get("/:id", getMotorcycleById);

module.exports = router;
