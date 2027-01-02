const db = require("../config/db");
const {
    INSPECTION_AREAS,
    PART_LABELS,
    PASS_RATING,
    calculateConditionScore
} = require("../config/inspectionAreas");

const { findPhotos } = require("./photoController");

const DAMAGE_LEVELS = ["none", "minor", "major"];

const isPositiveInt = (value) =>
    Number.isInteger(Number(value)) && Number(value) > 0;

const cleanText = (value) =>
    typeof value === "string" && value.trim() ? value.trim() : null;

// Check the list of defects the mechanic sent: [{ part: "chain", note: "Loose" }]
// Returns the cleaned list, and adds to errors when something is wrong.
const readDefects = (list, errors) => {
    if (!Array.isArray(list)) {
        errors.push("defects must be a list.");
        return [];
    }

    const seen = new Set();
    const defects = [];

    for (const item of list) {
        const label = Object.hasOwn(PART_LABELS, item?.part) && PART_LABELS[item.part];
        const note = cleanText(item?.note);

        if (!label || seen.has(item.part)) {
            errors.push("Each defect needs a different, valid part.");
            break;
        }
        if (!note || note.length > 255) {
            errors.push(`Say what is wrong with: ${label} (up to 255 characters).`);
        }
        seen.add(item.part);
        defects.push({ part: item.part, note });
    }

    return defects;
};

const handleDbError = (res, error, action) => {
    console.error(`Error ${action}:`, error.message);
    return res.status(500).json({ message: `Failed ${action}.` });
};

// Turn a database row into the shape the frontend uses
const formatInspection = (row) => {
    const ratings = Object.fromEntries(
        INSPECTION_AREAS.map((area) => [area.key, row[`${area.key}_rating`]])
    );

    return {
        inspection_id: row.inspection_id,
        inspection_type: row.inspection_type,
        condition_score: Number(row.condition_score),
        accident_damage: row.accident_damage,
        notes: row.notes,
        created_at: row.created_at,
        passed: Object.values(ratings).every((rating) => rating >= PASS_RATING),
        ratings,
        defects: row.defects
    };
};

// Every inspection of a bike with its defects, newest first
const findInspections = async (motorcycleId) => {
    const [inspections] = await db.promise().execute(
        `SELECT i.*, u.full_name AS mechanic_name
         FROM inspections i
         JOIN users u ON u.user_id = i.mechanic_id
         WHERE i.motorcycle_id = ?
         ORDER BY i.inspection_id DESC`,
        [motorcycleId]
    );
    const [defects] = await db.promise().execute(
        `SELECT d.inspection_id, d.part_key, d.note
         FROM inspection_defects d
         JOIN inspections i ON i.inspection_id = d.inspection_id
         WHERE i.motorcycle_id = ?
         ORDER BY d.defect_id`,
        [motorcycleId]
    );

    for (const inspection of inspections) {
        inspection.defects = defects
            .filter((row) => row.inspection_id === inspection.inspection_id)
            .map((row) => ({ part: row.part_key, note: row.note }));
    }
    return inspections;
};

const findRepairs = async (motorcycleId) => {
    const [rows] = await db.promise().execute(
        `SELECT r.repair_id, r.work_done, r.parts_used, r.cost_npr,
                r.created_at, u.full_name AS mechanic_name
         FROM repairs r
         JOIN users u ON u.user_id = r.mechanic_id
         WHERE r.motorcycle_id = ?
         ORDER BY r.repair_id DESC`,
        [motorcycleId]
    );
    return rows;
};

// A bike is ready for sale when its newest inspection is a final one that
// passed, and no repair was done after it.
const isReadyForSale = async (motorcycleId) => {
    const inspections = await findInspections(motorcycleId);
    const latest = inspections[0];

    if (!latest || latest.inspection_type !== "final") {
        return false;
    }
    if (!formatInspection(latest).passed) {
        return false;
    }

    const repairs = await findRepairs(motorcycleId);
    return !repairs.some((repair) => repair.created_at > latest.created_at);
};

// STAFF: every used bike that has not been sold
const getWorkshopBikes = async (req, res) => {
    try {
        const [bikes] = await db.promise().execute(
            `SELECT m.motorcycle_id, m.status, m.manufacture_year, m.color,
                    m.mileage_km, m.created_at, m.updated_at,
                    b.brand_name, mo.model_name,
                    (SELECT i.condition_score FROM inspections i
                     WHERE i.motorcycle_id = m.motorcycle_id
                       AND i.inspection_type = 'initial'
                     ORDER BY i.inspection_id LIMIT 1) AS arrival_score,
                    (SELECT i.condition_score FROM inspections i
                     WHERE i.motorcycle_id = m.motorcycle_id
                       AND i.inspection_type = 'final'
                     ORDER BY i.inspection_id DESC LIMIT 1) AS condition_score,
                    (SELECT COALESCE(SUM(r.cost_npr), 0) FROM repairs r
                     WHERE r.motorcycle_id = m.motorcycle_id) AS repair_cost,
                    (SELECT p.file_name FROM motorcycle_photos p
                     WHERE p.motorcycle_id = m.motorcycle_id
                     ORDER BY p.view LIMIT 1) AS cover_photo
             FROM motorcycles m
             JOIN motorcycle_models mo ON m.model_id = mo.model_id
             JOIN motorcycle_brands b ON mo.brand_id = b.brand_id
             WHERE m.showroom_type = 'reconditioned' AND m.status <> 'sold'
             ORDER BY m.motorcycle_id DESC`
        );

        for (const bike of bikes) {
            bike.ready_for_sale =
                bike.status === "in_repair" &&
                (await isReadyForSale(bike.motorcycle_id));
        }

        return res.status(200).json(bikes);
    } catch (error) {
        return handleDbError(res, error, "retrieving workshop motorcycles");
    }
};

// STAFF: one bike with its full inspection and repair history
const getWorkshopBike = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isPositiveInt(id)) {
            return res.status(400).json({ message: "Invalid motorcycle ID." });
        }

        const [bikes] = await db.promise().execute(
            `SELECT m.motorcycle_id, m.status, m.manufacture_year, m.color,
                    m.mileage_km, m.price_npr, m.chassis_number,
                    m.registration_number, m.description, m.created_at,
                    b.brand_name, mo.model_name
             FROM motorcycles m
             JOIN motorcycle_models mo ON m.model_id = mo.model_id
             JOIN motorcycle_brands b ON mo.brand_id = b.brand_id
             WHERE m.motorcycle_id = ? AND m.showroom_type = 'reconditioned'`,
            [id]
        );

        if (bikes.length === 0) {
            return res.status(404).json({ message: "Motorcycle not found." });
        }

        const bike = bikes[0];
        const inspections = await findInspections(id);

        return res.status(200).json({
            ...bike,
            ready_for_sale:
                bike.status === "in_repair" && (await isReadyForSale(id)),
            photos: await findPhotos(id),
            areas: INSPECTION_AREAS,
            inspections: inspections.map((row) => ({
                ...formatInspection(row),
                mechanic_name: row.mechanic_name
            })),
            repairs: await findRepairs(id)
        });
    } catch (error) {
        return handleDbError(res, error, "retrieving the motorcycle");
    }
};

// MECHANIC: save an inspection.
// The bike's status decides the type, so the steps cannot be skipped:
// in_inspection -> initial inspection -> in_repair -> final inspection
const createInspection = async (req, res) => {
    const { id } = req.params;
    const body = req.body || {};
    const errors = [];

    if (!isPositiveInt(id)) {
        return res.status(400).json({ message: "Invalid motorcycle ID." });
    }

    const ratings = {};
    for (const area of INSPECTION_AREAS) {
        const rating = Number(body.ratings?.[area.key]);
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            errors.push(`${area.label} needs a rating from 1 to 5.`);
        }
        ratings[area.key] = rating;
    }
    if (!DAMAGE_LEVELS.includes(body.accident_damage)) {
        errors.push("accident_damage must be none, minor or major.");
    }
    const defects = readDefects(body.defects ?? [], errors);

    if (errors.length > 0) {
        return res.status(400).json({ message: errors.join(" ") });
    }

    // A transaction saves the inspection, its defects and the status change
    // together, or none of them if something fails halfway.
    let connection;
    try {
        connection = await db.promise().getConnection();
        await connection.beginTransaction();

        const [bikes] = await connection.execute(
            `SELECT status FROM motorcycles
             WHERE motorcycle_id = ? AND showroom_type = 'reconditioned'
             FOR UPDATE`,
            [id]
        );

        if (bikes.length === 0) {
            await connection.rollback();
            return res.status(404).json({ message: "Motorcycle not found." });
        }

        const { status } = bikes[0];

        if (status !== "in_inspection" && status !== "in_repair") {
            await connection.rollback();
            return res.status(409).json({
                message: "This motorcycle is not in the workshop."
            });
        }

        const type = status === "in_inspection" ? "initial" : "final";
        const score = calculateConditionScore(ratings);

        const [inspection] = await connection.execute(
            `INSERT INTO inspections
             (motorcycle_id, mechanic_id, inspection_type, engine_rating,
              brakes_rating, body_frame_rating, suspension_rating,
              tyres_rating, electricals_rating, condition_score,
              accident_damage, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                id, req.user.user_id, type, ratings.engine,
                ratings.brakes, ratings.body_frame, ratings.suspension,
                ratings.tyres, ratings.electricals, score,
                body.accident_damage, cleanText(body.notes)
            ]
        );

        for (const defect of defects) {
            await connection.execute(
                `INSERT INTO inspection_defects (inspection_id, part_key, note)
                 VALUES (?, ?, ?)`,
                [inspection.insertId, defect.part, defect.note]
            );
        }

        if (type === "initial") {
            await connection.execute(
                "UPDATE motorcycles SET status = 'in_repair' WHERE motorcycle_id = ?",
                [id]
            );
        }

        await connection.commit();

        return res.status(201).json({
            message: `The ${type} inspection was saved.`,
            condition_score: score
        });
    } catch (error) {
        if (connection) {
            await connection.rollback().catch(() => {});
        }
        return handleDbError(res, error, "saving the inspection");
    } finally {
        if (connection) {
            connection.release();
        }
    }
};

// MECHANIC: record one repair job
const createRepair = async (req, res) => {
    try {
        const { id } = req.params;
        const body = req.body || {};
        const workDone = cleanText(body.work_done);
        const partsUsed = cleanText(body.parts_used);
        const cost = Number(body.cost_npr || 0);

        if (!isPositiveInt(id)) {
            return res.status(400).json({ message: "Invalid motorcycle ID." });
        }
        if (!workDone || workDone.length > 255) {
            return res.status(400).json({
                message: "Describe the work done in 1 to 255 characters."
            });
        }
        if (partsUsed && partsUsed.length > 255) {
            return res.status(400).json({
                message: "Parts used must be 255 characters or less."
            });
        }
        if (!Number.isFinite(cost) || cost < 0 || cost > 9999999) {
            return res.status(400).json({
                message: "cost_npr must be a number from 0 to 9999999."
            });
        }

        const [bikes] = await db.promise().execute(
            `SELECT status FROM motorcycles
             WHERE motorcycle_id = ? AND showroom_type = 'reconditioned'`,
            [id]
        );

        if (bikes.length === 0) {
            return res.status(404).json({ message: "Motorcycle not found." });
        }
        if (bikes[0].status !== "in_repair") {
            return res.status(409).json({
                message: "Repairs can only be added while the motorcycle is in repair."
            });
        }

        await db.promise().execute(
            `INSERT INTO repairs
             (motorcycle_id, mechanic_id, work_done, parts_used, cost_npr)
             VALUES (?, ?, ?, ?, ?)`,
            [id, req.user.user_id, workDone, partsUsed, cost]
        );

        return res.status(201).json({ message: "The repair was saved." });
    } catch (error) {
        return handleDbError(res, error, "saving the repair");
    }
};

// What a buyer should read about one part.
// A defect from the first inspection that is gone in the final one was repaired.
const describePart = (part, before, after) => {
    const isPart = (defect) => defect.part === part.key;
    const found = before?.defects.find(isPart);
    const remaining = after.defects.find(isPart);

    if (remaining) {
        return { key: part.key, label: part.label, status: "noted", note: remaining.note };
    }
    if (found) {
        return { key: part.key, label: part.label, status: "repaired", note: found.note };
    }
    return { key: part.key, label: part.label, status: "ok", note: null };
};

// PUBLIC: the condition report customers see for a bike that is for sale.
// Repair costs and staff names stay private.
const getConditionReport = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isPositiveInt(id)) {
            return res.status(400).json({ message: "Invalid motorcycle ID." });
        }

        const [bikes] = await db.promise().execute(
            `SELECT motorcycle_id FROM motorcycles
             WHERE motorcycle_id = ? AND status IN ('available', 'reserved')`,
            [id]
        );

        if (bikes.length === 0) {
            return res.status(404).json({ message: "Motorcycle not found." });
        }

        const inspections = (await findInspections(id)).map(formatInspection);
        const after = inspections.find((item) => item.inspection_type === "final");
        const before = inspections.find((item) => item.inspection_type === "initial");

        if (!after) {
            return res.status(200).json(null);
        }

        const repairs = await findRepairs(id);

        return res.status(200).json({
            condition_score: after.condition_score,
            arrival_score: before ? before.condition_score : null,
            accident_damage: after.accident_damage,
            notes: after.notes,
            inspected_at: after.created_at,
            areas: INSPECTION_AREAS.map((area) => ({
                key: area.key,
                label: area.label,
                weight: area.weight,
                rating: after.ratings[area.key],
                arrival_rating: before ? before.ratings[area.key] : null,
                parts: area.parts.map((part) => describePart(part, before, after))
            })),
            repairs: repairs.map((repair) => ({
                repair_id: repair.repair_id,
                work_done: repair.work_done,
                parts_used: repair.parts_used,
                created_at: repair.created_at
            }))
        });
    } catch (error) {
        return handleDbError(res, error, "retrieving the condition report");
    }
};

module.exports = {
    isReadyForSale,
    getWorkshopBikes,
    getWorkshopBike,
    createInspection,
    createRepair,
    getConditionReport
};
