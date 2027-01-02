
const path = require("path");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const motorcycleRoutes = require("./routes/motorcycleRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const workshopRoutes = require("./routes/workshopRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/motorcycles", motorcycleRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/workshop", workshopRoutes);

// Bike photos uploaded by the Admin
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Test API route
app.get("/", (req, res) => {
    res.send("Motorcycle Showroom Backend is running!");
});

// Errors raised before a controller runs, such as a photo that is too large
app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }
    const tooLarge = error.status === 413;
    return res.status(error.status || 500).json({
        message: tooLarge ? "The file is too large." : "The request could not be read."
    });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
