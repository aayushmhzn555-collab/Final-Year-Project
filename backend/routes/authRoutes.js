
const express = require("express");
const router = express.Router();

const {
    register,
    login
} = require("../controllers/authController");

const {
    authenticateToken,
    authorizeRole
} = require("../middleware/authMiddleware");

// Public routes
router.post("/register", register);
router.post("/login", login);

// Protected route: any logged-in user
router.get("/profile", authenticateToken, (req, res) => {
    res.status(200).json({
        message: "Authenticated successfully.",
        user: req.user
    });
});

// Admin-only route
router.get(
    "/admin",
    authenticateToken,
    authorizeRole("Admin"),
    (req, res) => {
        res.status(200).json({
            message: "Welcome to the Admin dashboard."
        });
    }
);

module.exports = router;
