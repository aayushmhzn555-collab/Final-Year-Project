const express = require("express");
const router = express.Router();

const {
    getWorkshopBikes,
    getWorkshopBike,
    createInspection,
    createRepair
} = require("../controllers/workshopController");

const {
    authenticateToken,
    authorizeRole
} = require("../middleware/authMiddleware");

const staffOnly = [authenticateToken, authorizeRole("Mechanic", "Admin")];
const mechanicOnly = [authenticateToken, authorizeRole("Mechanic")];

router.get("/", staffOnly, getWorkshopBikes);
router.get("/:id", staffOnly, getWorkshopBike);
router.post("/:id/inspections", mechanicOnly, createInspection);
router.post("/:id/repairs", mechanicOnly, createRepair);

module.exports = router;
