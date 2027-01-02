const db = require("../config/db");
const { findPhotos } = require("./photoController");
const { isReadyForSale } = require("./workshopController");

const SHOWROOM_TYPES = ["new", "reconditioned"];
const STATUSES = ["in_inspection", "in_repair", "available", "reserved", "sold"];

// Columns shown to everyone. Admin queries also include chassis_number.
const PUBLIC_COLUMNS = `
    m.motorcycle_id, m.showroom_type, m.status,
    b.brand_id, b.brand_name, mo.model_id, mo.model_name, mo.engine_cc,
    m.manufacture_year, m.color, m.mileage_km, m.price_npr,
    m.registration_number, m.description, m.created_at, m.updated_at,
    (SELECT i.condition_score FROM inspections i
     WHERE i.motorcycle_id = m.motorcycle_id AND i.inspection_type = 'final'
     ORDER BY i.inspection_id DESC LIMIT 1) AS condition_score,
    (SELECT p.file_name FROM motorcycle_photos p
     WHERE p.motorcycle_id = m.motorcycle_id
     ORDER BY p.view LIMIT 1) AS cover_photo
`;

const FROM_JOINS = `
    FROM motorcycles m
    JOIN motorcycle_models mo ON m.model_id = mo.model_id
    JOIN motorcycle_brands b ON mo.brand_id = b.brand_id
`;

const isPositiveInt = (value) =>
    Number.isInteger(Number(value)) && Number(value) > 0;

const cleanText = (value) =>
    typeof value === "string" && value.trim() ? value.trim() : null;

// Validate the request body for create/update.
const validateMotorcycle = async (body) => {
    const errors = [];
    const maxYear = new Date().getFullYear() + 1;

    const modelId = Number(body.model_id);
    const year = Number(body.manufacture_year);
    const price = Number(body.price_npr);
    const mileage =
        body.mileage_km === undefined || body.mileage_km === ""
            ? 0
            : Number(body.mileage_km);
    const status = body.status || "available";

    if (!isPositiveInt(modelId)) {
        errors.push("A valid model_id is required.");
    }
    if (!SHOWROOM_TYPES.includes(body.showroom_type)) {
        errors.push("showroom_type must be 'new' or 'reconditioned'.");
    }
    if (!Number.isInteger(year) || year < 1950 || year > maxYear) {
        errors.push(`manufacture_year must be between 1950 and ${maxYear}.`);
    }
    if (!Number.isFinite(price) || price <= 0) {
        errors.push("price_npr must be a positive number.");
    }
    if (!Number.isInteger(mileage) || mileage < 0) {
        errors.push("mileage_km must be a whole number of 0 or more.");
    }
    if (!STATUSES.includes(status)) {
        errors.push(`status must be one of: ${STATUSES.join(", ")}.`);
    }

    if (errors.length > 0) {
        return { errors };
    }

    // Check the model exists and apply the Royal Enfield rule
    const [models] = await db.promise().execute(
        `SELECT b.brand_name
         FROM motorcycle_models mo
         JOIN motorcycle_brands b ON mo.brand_id = b.brand_id
         WHERE mo.model_id = ?`,
        [modelId]
    );

    if (models.length === 0) {
        return { errors: ["Motorcycle model not found."] };
    }

    if (body.showroom_type === "new" && models[0].brand_name !== "Royal Enfield") {
        return {
            errors: ["The new showroom only accepts Royal Enfield motorcycles."]
        };
    }

    return {
        errors: [],
        data: {
            model_id: modelId,
            showroom_type: body.showroom_type,
            manufacture_year: year,
            color: cleanText(body.color),
            mileage_km: mileage,
            price_npr: price,
            chassis_number: cleanText(body.chassis_number),
            registration_number: cleanText(body.registration_number),
            status,
            description: cleanText(body.description)
        }
    };
};

// A used bike in the workshop can only leave it after a passed final inspection.
// Returns an error message, or null when the status change is allowed.
const checkLeavingWorkshop = async (id, newStatus) => {
    const workshopStatuses = ["in_inspection", "in_repair"];

    if (workshopStatuses.includes(newStatus)) {
        return null;
    }

    const [bikes] = await db.promise().execute(
        "SELECT showroom_type, status FROM motorcycles WHERE motorcycle_id = ?",
        [id]
    );
    const bike = bikes[0];

    if (
        bike &&
        bike.showroom_type === "reconditioned" &&
        workshopStatuses.includes(bike.status) &&
        !(await isReadyForSale(id))
    ) {
        return "This motorcycle needs a passed final inspection first.";
    }

    return null;
};

// Shared error handler for database errors
const handleDbError = (res, error, action) => {
    if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
            message: "Chassis number or registration number already exists."
        });
    }

    console.error(`Error ${action}:`, error.message);
    return res.status(500).json({ message: `Failed ${action}.` });
};


// PUBLIC: list bikes that are for sale. Optional ?type=new|reconditioned
const getInventory = async (req, res) => {
    try {
        const { type } = req.query;

        if (type && !SHOWROOM_TYPES.includes(type)) {
            return res.status(400).json({
                message: "type must be 'new' or 'reconditioned'."
            });
        }

        let sql = `SELECT ${PUBLIC_COLUMNS} ${FROM_JOINS}
                   WHERE m.status IN ('available', 'reserved')`;
        const params = [];

        if (type) {
            sql += " AND m.showroom_type = ?";
            params.push(type);
        }

        sql += " ORDER BY m.created_at DESC";

        const [rows] = await db.promise().execute(sql, params);
        return res.status(200).json(rows);
    } catch (error) {
        return handleDbError(res, error, "retrieving inventory");
    }
};

// PUBLIC: view one bike that is for sale
const getMotorcycleById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isPositiveInt(id)) {
            return res.status(400).json({ message: "Invalid motorcycle ID." });
        }

        const [rows] = await db.promise().execute(
            `SELECT ${PUBLIC_COLUMNS} ${FROM_JOINS}
             WHERE m.motorcycle_id = ? AND m.status IN ('available', 'reserved')`,
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "Motorcycle not found." });
        }

        return res.status(200).json({ ...rows[0], photos: await findPhotos(id) });
    } catch (error) {
        return handleDbError(res, error, "retrieving the motorcycle");
    }
};

// ADMIN: list every bike in any status. Optional ?type= and ?status=
const getAllInventory = async (req, res) => {
    try {
        const { type, status } = req.query;

        if (type && !SHOWROOM_TYPES.includes(type)) {
            return res.status(400).json({
                message: "type must be 'new' or 'reconditioned'."
            });
        }
        if (status && !STATUSES.includes(status)) {
            return res.status(400).json({
                message: `status must be one of: ${STATUSES.join(", ")}.`
            });
        }

        let sql = `SELECT ${PUBLIC_COLUMNS}, m.chassis_number ${FROM_JOINS} WHERE 1 = 1`;
        const params = [];

        if (type) {
            sql += " AND m.showroom_type = ?";
            params.push(type);
        }
        if (status) {
            sql += " AND m.status = ?";
            params.push(status);
        }

        sql += " ORDER BY m.created_at DESC";

        const [rows] = await db.promise().execute(sql, params);
        return res.status(200).json(rows);
    } catch (error) {
        return handleDbError(res, error, "retrieving inventory");
    }
};

// ADMIN: add a motorcycle
const createMotorcycle = async (req, res) => {
    try {
        const { errors, data } = await validateMotorcycle(req.body || {});

        if (errors.length > 0) {
            return res.status(400).json({ message: errors.join(" ") });
        }

        // Used bikes always start with an inspection
        if (data.showroom_type === "reconditioned") {
            if (req.body.status && req.body.status !== "in_inspection") {
                return res.status(400).json({
                    message: "A reconditioned motorcycle must start as in_inspection."
                });
            }
            data.status = "in_inspection";
        }

        const [result] = await db.promise().execute(
            `INSERT INTO motorcycles
             (model_id, showroom_type, manufacture_year, color, mileage_km,
              price_npr, chassis_number, registration_number, status, description)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                data.model_id, data.showroom_type, data.manufacture_year,
                data.color, data.mileage_km, data.price_npr,
                data.chassis_number, data.registration_number,
                data.status, data.description
            ]
        );

        return res.status(201).json({
            message: "Motorcycle added successfully.",
            motorcycle_id: result.insertId
        });
    } catch (error) {
        return handleDbError(res, error, "adding the motorcycle");
    }
};

// ADMIN: update all details of a motorcycle
const updateMotorcycle = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isPositiveInt(id)) {
            return res.status(400).json({ message: "Invalid motorcycle ID." });
        }

        const { errors, data } = await validateMotorcycle(req.body || {});

        if (errors.length > 0) {
            return res.status(400).json({ message: errors.join(" ") });
        }

        const blocked = await checkLeavingWorkshop(id, data.status);
        if (blocked) {
            return res.status(409).json({ message: blocked });
        }

        const [result] = await db.promise().execute(
            `UPDATE motorcycles
             SET model_id = ?, showroom_type = ?, manufacture_year = ?,
                 color = ?, mileage_km = ?, price_npr = ?,
                 chassis_number = ?, registration_number = ?,
                 status = ?, description = ?
             WHERE motorcycle_id = ?`,
            [
                data.model_id, data.showroom_type, data.manufacture_year,
                data.color, data.mileage_km, data.price_npr,
                data.chassis_number, data.registration_number,
                data.status, data.description, id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Motorcycle not found." });
        }

        return res.status(200).json({ message: "Motorcycle updated successfully." });
    } catch (error) {
        return handleDbError(res, error, "updating the motorcycle");
    }
};

// ADMIN: change only the status (e.g. in_inspection -> in_repair -> available)
const updateMotorcycleStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body || {};

        if (!isPositiveInt(id)) {
            return res.status(400).json({ message: "Invalid motorcycle ID." });
        }
        if (!STATUSES.includes(status)) {
            return res.status(400).json({
                message: `status must be one of: ${STATUSES.join(", ")}.`
            });
        }

        const blocked = await checkLeavingWorkshop(id, status);
        if (blocked) {
            return res.status(409).json({ message: blocked });
        }

        const [result] = await db.promise().execute(
            "UPDATE motorcycles SET status = ? WHERE motorcycle_id = ?",
            [status, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Motorcycle not found." });
        }

        return res.status(200).json({ message: `Status changed to ${status}.` });
    } catch (error) {
        return handleDbError(res, error, "updating the status");
    }
};

module.exports = {
    getInventory,
    getMotorcycleById,
    getAllInventory,
    createMotorcycle,
    updateMotorcycle,
    updateMotorcycleStatus
};
