const express = require("express");
const router = express.Router();

const {
    getBrands,
    getModelsByBrand
} = require("../controllers/motorcycleController");

// Get all motorcycle brands
router.get("/brands", getBrands);

// Get models for a specific brand
router.get("/brands/:brandId/models", getModelsByBrand);

module.exports = router;
