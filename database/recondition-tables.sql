-- Tables for the recondition workflow: inspections, defects, repairs and photos.
-- Safe to run again: existing tables are left alone.

-- One row per inspection, so the "before" and "after" results are both kept.
CREATE TABLE IF NOT EXISTS inspections (
    inspection_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    motorcycle_id INT NOT NULL,
    mechanic_id INT NOT NULL,
    inspection_type ENUM('initial', 'final') NOT NULL,
    engine_rating TINYINT NOT NULL CHECK (engine_rating BETWEEN 1 AND 5),
    brakes_rating TINYINT NOT NULL CHECK (brakes_rating BETWEEN 1 AND 5),
    body_frame_rating TINYINT NOT NULL CHECK (body_frame_rating BETWEEN 1 AND 5),
    suspension_rating TINYINT NOT NULL CHECK (suspension_rating BETWEEN 1 AND 5),
    tyres_rating TINYINT NOT NULL CHECK (tyres_rating BETWEEN 1 AND 5),
    electricals_rating TINYINT NOT NULL CHECK (electricals_rating BETWEEN 1 AND 5),
    condition_score DECIMAL(5,2) NOT NULL,
    accident_damage ENUM('none', 'minor', 'major') NOT NULL DEFAULT 'none',
    notes TEXT,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    FOREIGN KEY (motorcycle_id) REFERENCES motorcycles (motorcycle_id),
    FOREIGN KEY (mechanic_id) REFERENCES users (user_id)
);

-- One row per repair job done on a bike.
CREATE TABLE IF NOT EXISTS repairs (
    repair_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    motorcycle_id INT NOT NULL,
    mechanic_id INT NOT NULL,
    work_done VARCHAR(255) NOT NULL,
    parts_used VARCHAR(255) DEFAULT NULL,
    cost_npr DECIMAL(12,2) NOT NULL DEFAULT 0 CHECK (cost_npr >= 0),
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    FOREIGN KEY (motorcycle_id) REFERENCES motorcycles (motorcycle_id),
    FOREIGN KEY (mechanic_id) REFERENCES users (user_id)
);

-- One row per part that had a problem in an inspection. Parts without a row
-- were fine. The part names are in backend/config/inspectionAreas.js.
CREATE TABLE IF NOT EXISTS inspection_defects (
    defect_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    inspection_id INT NOT NULL,
    part_key VARCHAR(30) NOT NULL,
    note VARCHAR(255) NOT NULL,
    UNIQUE KEY one_note_per_part (inspection_id, part_key),
    FOREIGN KEY (inspection_id) REFERENCES inspections (inspection_id)
);

-- Photos of each bike, one for each view. The files are in backend/uploads.
CREATE TABLE IF NOT EXISTS motorcycle_photos (
    photo_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    motorcycle_id INT NOT NULL,
    view ENUM('side', 'front', 'meter', 'engine') NOT NULL,
    file_name VARCHAR(100) NOT NULL,
    credit VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY one_photo_per_view (motorcycle_id, view),
    FOREIGN KEY (motorcycle_id) REFERENCES motorcycles (motorcycle_id)
);
