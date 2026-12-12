
const db = require("../config/db");

// Get all motorcycle brands
const getBrands = (req, res) => {
    const sql = "SELECT * FROM motorcycle_brands ORDER BY brand_name";

    db.query(sql, (error, results) => {
        if (error) {
            console.error("Error fetching brands:", error);
            return res.status(500).json({
                message: "Failed to retrieve motorcycle brands."
            });
        }

        res.status(200).json(results);
    });
};

// Get models belonging to a specific brand
const getModelsByBrand = (req, res) => {
    const { brandId } = req.params;

    if (!Number.isInteger(Number(brandId)) || Number(brandId) <= 0) {
        return res.status(400).json({
            message: "Invalid brand ID."
        });
    }

    const sql = `
        SELECT model_id, brand_id, model_name, engine_cc
        FROM motorcycle_models
        WHERE brand_id = ?
        ORDER BY model_name
    `;

    db.query(sql, [brandId], (error, results) => {
        if (error) {
            console.error("Error fetching models:", error);
            return res.status(500).json({
                message: "Failed to retrieve motorcycle models."
            });
        }

        res.status(200).json(results);
    });
};

module.exports = {
    getBrands,
    getModelsByBrand
};
