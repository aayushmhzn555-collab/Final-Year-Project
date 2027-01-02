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
    savePhoto,
    removePhoto,
    MAX_PHOTO_SIZE
} = require("../controllers/photoController");
const { getConditionReport } = require("../controllers/workshopController");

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

// The request body is the image file itself, so read it as raw bytes
router.put(
    "/:id/photos/:view",
    adminOnly,
    express.raw({ type: "image/*", limit: MAX_PHOTO_SIZE }),
    savePhoto
);
router.delete("/:id/photos/:view", adminOnly, removePhoto);

// Public routes
router.get("/", getInventory);
router.get("/:id", getMotorcycleById);
router.get("/:id/report", getConditionReport);

module.exports = router;
