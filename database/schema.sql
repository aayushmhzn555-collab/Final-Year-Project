/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `motorcycle_brands` (
  `brand_id` int NOT NULL AUTO_INCREMENT,
  `brand_name` varchar(100) NOT NULL,
  PRIMARY KEY (`brand_id`),
  UNIQUE KEY `brand_name` (`brand_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `motorcycle_models` (
  `model_id` int NOT NULL AUTO_INCREMENT,
  `brand_id` int NOT NULL,
  `model_name` varchar(100) NOT NULL,
  `engine_cc` int DEFAULT NULL,
  PRIMARY KEY (`model_id`),
  UNIQUE KEY `brand_id` (`brand_id`,`model_name`),
  CONSTRAINT `motorcycle_models_ibfk_1` FOREIGN KEY (`brand_id`) REFERENCES `motorcycle_brands` (`brand_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `motorcycles` (
  `motorcycle_id` int NOT NULL AUTO_INCREMENT,
  `model_id` int NOT NULL,
  `showroom_type` enum('new','reconditioned') NOT NULL,
  `manufacture_year` smallint NOT NULL,
  `color` varchar(50) DEFAULT NULL,
  `mileage_km` int unsigned NOT NULL DEFAULT '0',
  `price_npr` decimal(12,2) NOT NULL,
  `chassis_number` varchar(50) DEFAULT NULL,
  `registration_number` varchar(20) DEFAULT NULL,
  `status` enum('in_inspection','in_repair','available','reserved','sold') NOT NULL DEFAULT 'available',
  `description` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`motorcycle_id`),
  UNIQUE KEY `chassis_number` (`chassis_number`),
  UNIQUE KEY `registration_number` (`registration_number`),
  KEY `model_id` (`model_id`),
  CONSTRAINT `motorcycles_ibfk_1` FOREIGN KEY (`model_id`) REFERENCES `motorcycle_models` (`model_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `role_id` int NOT NULL AUTO_INCREMENT,
  `role_name` varchar(50) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`role_id`),
  UNIQUE KEY `role_name` (`role_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `user_id` int NOT NULL AUTO_INCREMENT,
  `role_id` int NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `status` enum('active','inactive') DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `email` (`email`),
  KEY `role_id` (`role_id`),
  CONSTRAINT `users_ibfk_1` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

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
