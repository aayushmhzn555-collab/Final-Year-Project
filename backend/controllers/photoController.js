const { randomUUID } = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const db = require("../config/db");

const UPLOAD_FOLDER = path.join(__dirname, "..", "uploads");
const MAX_PHOTO_SIZE = "5mb";

// A bike has one photo of each view. The first one it has is the cover.
const PHOTO_VIEWS = ["side", "front", "meter", "engine"];

// The first bytes of a file show what it really is. The name and type that
// the browser sends could say anything.
const getImageExtension = (bytes) => {
    const starts = (hex) => bytes.subarray(0, hex.length / 2).toString("hex") === hex;

    if (starts("ffd8ff")) return "jpg";
    if (starts("89504e47")) return "png";
    if (starts("52494646") && bytes.subarray(8, 12).toString() === "WEBP") {
        return "webp";
    }
    return null;
};

const findPhotos = async (motorcycleId) => {
    const [photos] = await db.promise().execute(
        `SELECT view, file_name, credit FROM motorcycle_photos
         WHERE motorcycle_id = ? ORDER BY view`,
        [motorcycleId]
    );
    return photos;
};

// Returns an error message, or null when the address is fine
const checkPhotoAddress = ({ id, view }) => {
    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        return "Invalid motorcycle ID.";
    }
    if (!PHOTO_VIEWS.includes(view)) {
        return `The photo view must be one of: ${PHOTO_VIEWS.join(", ")}.`;
    }
    return null;
};

// The sample photos in uploads/demo are part of the project, so keep those files
const deletePhotoFile = async (fileName) => {
    if (!fileName.startsWith("demo/")) {
        await fs.rm(path.join(UPLOAD_FOLDER, fileName), { force: true });
    }
};

// ADMIN: add a photo, or replace the one already saved for that view.
// The file goes in backend/uploads and only its name goes in the database.
const savePhoto = async (req, res) => {
    const { id, view } = req.params;

    const addressError = checkPhotoAddress(req.params);
    if (addressError) {
        return res.status(400).json({ message: addressError });
    }

    const extension = Buffer.isBuffer(req.body) && getImageExtension(req.body);
    if (!extension) {
        return res.status(400).json({
            message: "The photo must be a JPG, PNG or WebP image."
        });
    }

    try {
        const [bikes] = await db.promise().execute(
            "SELECT motorcycle_id FROM motorcycles WHERE motorcycle_id = ?",
            [id]
        );
        if (bikes.length === 0) {
            return res.status(404).json({ message: "Motorcycle not found." });
        }

        const oldPhoto = (await findPhotos(id)).find((photo) => photo.view === view);

        // Our own random name, so a file can never overwrite another one
        const fileName = `${randomUUID()}.${extension}`;
        await fs.mkdir(UPLOAD_FOLDER, { recursive: true });
        await fs.writeFile(path.join(UPLOAD_FOLDER, fileName), req.body);

        await db.promise().execute(
            `INSERT INTO motorcycle_photos (motorcycle_id, view, file_name)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE file_name = VALUES(file_name), credit = NULL`,
            [id, view, fileName]
        );

        if (oldPhoto) {
            await deletePhotoFile(oldPhoto.file_name);
        }

        return res.status(200).json({ message: "The photo was saved." });
    } catch (error) {
        console.error("Error saving the photo:", error.message);
        return res.status(500).json({ message: "Failed saving the photo." });
    }
};

// ADMIN: remove a photo from the database, then its file
const removePhoto = async (req, res) => {
    const { id, view } = req.params;

    const addressError = checkPhotoAddress(req.params);
    if (addressError) {
        return res.status(400).json({ message: addressError });
    }

    try {
        const photo = (await findPhotos(id)).find((item) => item.view === view);
        if (!photo) {
            return res.status(404).json({ message: "Photo not found." });
        }

        await db.promise().execute(
            "DELETE FROM motorcycle_photos WHERE motorcycle_id = ? AND view = ?",
            [id, view]
        );
        await deletePhotoFile(photo.file_name);

        return res.status(200).json({ message: "The photo was removed." });
    } catch (error) {
        console.error("Error removing the photo:", error.message);
        return res.status(500).json({ message: "Failed removing the photo." });
    }
};

module.exports = { MAX_PHOTO_SIZE, findPhotos, savePhoto, removePhoto };
