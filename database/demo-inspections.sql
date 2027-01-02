-- Sample inspections, defects, repairs and photos for the DEMO-RC bikes. Made-up data.
-- Needs: demo-reconditioned.sql loaded and at least one Mechanic account.
-- Safe to run again: bikes that already have an inspection or repair are skipped.

SET @mechanic = (
    SELECT u.user_id FROM users u JOIN roles r ON r.role_id = u.role_id
    WHERE r.role_name = 'Mechanic' ORDER BY u.user_id LIMIT 1
);

-- One extra bike that has just arrived, so the mechanic has something to inspect
INSERT INTO motorcycles
    (model_id, showroom_type, manufacture_year, color, mileage_km,
     price_npr, chassis_number, status, description)
SELECT mo.model_id, 'reconditioned', 2021, 'Blue', 22600, 285000,
       'DEMO-RC-008', 'in_inspection', 'Just arrived at the showroom.'
FROM motorcycle_models mo JOIN motorcycle_brands b ON b.brand_id = mo.brand_id
WHERE b.brand_name = 'Yamaha' AND mo.model_name = 'MT-15'
  AND NOT EXISTS (SELECT 1 FROM motorcycles WHERE chassis_number = 'DEMO-RC-008');

-- Bikes that still need sample history
CREATE TEMPORARY TABLE demo_targets AS
SELECT m.motorcycle_id, m.chassis_number
FROM motorcycles m
WHERE m.chassis_number LIKE 'DEMO-RC-%'
  AND NOT EXISTS (SELECT 1 FROM inspections i WHERE i.motorcycle_id = m.motorcycle_id)
  AND NOT EXISTS (SELECT 1 FROM repairs r WHERE r.motorcycle_id = m.motorcycle_id);

-- Same weights as backend/config/inspectionAreas.js:
-- engine 30, brakes 20, body and frame 20, suspension/tyres/electricals 10 each
INSERT INTO inspections
    (motorcycle_id, mechanic_id, inspection_type, engine_rating, brakes_rating,
     body_frame_rating, suspension_rating, tyres_rating, electricals_rating,
     condition_score, accident_damage, notes, created_at)
SELECT t.motorcycle_id, @mechanic, d.kind, d.eng, d.brk, d.body, d.sus, d.tyr, d.ele,
       (d.eng * 30 + d.brk * 20 + d.body * 20 + d.sus * 10 + d.tyr * 10 + d.ele * 10) / 5,
       d.accident, d.notes, NOW(3) - INTERVAL d.days_ago DAY
FROM (
    SELECT 'DEMO-RC-001' AS chassis, 'initial' AS kind, 4 AS eng, 2 AS brk, 4 AS body,
           3 AS sus, 3 AS tyr, 4 AS ele, 'none' AS accident,
           'Chain set worn. Rear brake shoes below the safe limit.' AS notes, 12 AS days_ago
    UNION ALL SELECT 'DEMO-RC-001', 'final', 4, 5, 4, 4, 3, 4, 'none',
           'Brakes and chain are good now. Tyres have about half their tread left.', 5
    UNION ALL SELECT 'DEMO-RC-002', 'initial', 4, 4, 2, 4, 2, 4, 'minor',
           'Scraped side fairing from a low-speed fall. Front tyre worn.', 11
    UNION ALL SELECT 'DEMO-RC-002', 'final', 4, 4, 4, 4, 5, 4, 'minor',
           'Fairing repainted. The frame is straight.', 6
    UNION ALL SELECT 'DEMO-RC-003', 'initial', 4, 4, 5, 4, 4, 5, 'none',
           'Clean bike. Only a general service is due.', 9
    UNION ALL SELECT 'DEMO-RC-003', 'final', 5, 4, 5, 4, 4, 5, 'none',
           'Service done. Runs smoothly.', 7
    UNION ALL SELECT 'DEMO-RC-004', 'initial', 2, 3, 3, 3, 3, 2, 'none',
           'Clutch slips under load. Battery does not hold charge.', 14
    UNION ALL SELECT 'DEMO-RC-004', 'final', 4, 3, 3, 3, 3, 4, 'none',
           'Clutch and battery sorted. Light cosmetic wear remains.', 8
    UNION ALL SELECT 'DEMO-RC-005', 'initial', 4, 2, 4, 2, 3, 4, 'none',
           'Front pads finished. Fork oil leaking.', 13
    UNION ALL SELECT 'DEMO-RC-005', 'final', 4, 4, 4, 4, 3, 4, 'none',
           'Front brake and fork are good after the repair.', 4
    UNION ALL SELECT 'DEMO-RC-006', 'initial', 3, 4, 4, 4, 4, 4, 'none',
           'Chain and sprockets worn and noisy.', 10
    UNION ALL SELECT 'DEMO-RC-006', 'final', 4, 4, 4, 4, 4, 4, 'none',
           'New chain set runs quietly.', 3
    UNION ALL SELECT 'DEMO-RC-007', 'initial', 2, 4, 3, 4, 3, 4, 'minor',
           'Radiator leaks and the engine runs hot.', 2
) AS d
JOIN demo_targets t ON t.chassis_number = d.chassis
ORDER BY d.days_ago DESC;

INSERT INTO repairs (motorcycle_id, mechanic_id, work_done, parts_used, cost_npr, created_at)
SELECT t.motorcycle_id, @mechanic, d.work_done, d.parts, d.cost, NOW(3) - INTERVAL d.days_ago DAY
FROM (
    SELECT 'DEMO-RC-001' AS chassis, 'Replaced chain set and rear brake shoes' AS work_done,
           'Chain set, rear brake shoes' AS parts, 7500 AS cost, 8 AS days_ago
    UNION ALL SELECT 'DEMO-RC-002', 'Fitted new front tyre', 'Front tyre', 6500, 9
    UNION ALL SELECT 'DEMO-RC-002', 'Repaired and repainted side fairing', NULL, 8000, 8
    UNION ALL SELECT 'DEMO-RC-003', 'General service', 'Engine oil, air filter', 2500, 8
    UNION ALL SELECT 'DEMO-RC-004', 'Replaced clutch plates', 'Clutch plate set', 3500, 11
    UNION ALL SELECT 'DEMO-RC-004', 'Replaced battery', 'Battery', 3000, 10
    UNION ALL SELECT 'DEMO-RC-005', 'Replaced front disc pads', 'Front disc pads', 1800, 9
    UNION ALL SELECT 'DEMO-RC-005', 'Renewed fork oil seals', 'Fork oil seals, fork oil', 2800, 8
    UNION ALL SELECT 'DEMO-RC-006', 'Replaced chain and sprocket set', 'Chain and sprocket set', 6000, 6
) AS d
JOIN demo_targets t ON t.chassis_number = d.chassis;

INSERT INTO inspection_defects (inspection_id, part_key, note)
SELECT i.inspection_id, d.part, d.note
FROM (
    SELECT 'DEMO-RC-001' AS chassis, 'initial' AS kind, 'chain' AS part, 'Chain and sprocket teeth worn' AS note
    UNION ALL SELECT 'DEMO-RC-001', 'initial', 'rear-brake', 'Brake shoes below the safe limit'
    UNION ALL SELECT 'DEMO-RC-001', 'initial', 'front-tyre', 'About half the tread left'
    UNION ALL SELECT 'DEMO-RC-001', 'initial', 'rear-tyre', 'About half the tread left'
    UNION ALL SELECT 'DEMO-RC-001', 'final', 'front-tyre', 'About half the tread left'
    UNION ALL SELECT 'DEMO-RC-001', 'final', 'rear-tyre', 'About half the tread left'
    UNION ALL SELECT 'DEMO-RC-002', 'initial', 'tail', 'Side fairing scraped in a low-speed fall'
    UNION ALL SELECT 'DEMO-RC-002', 'initial', 'front-tyre', 'Tread worn out'
    UNION ALL SELECT 'DEMO-RC-004', 'initial', 'engine-block', 'Clutch slips under load'
    UNION ALL SELECT 'DEMO-RC-004', 'initial', 'battery', 'Does not hold charge'
    UNION ALL SELECT 'DEMO-RC-004', 'final', 'tank', 'Light scratches'
    UNION ALL SELECT 'DEMO-RC-005', 'initial', 'front-brake', 'Pads finished'
    UNION ALL SELECT 'DEMO-RC-005', 'initial', 'fork', 'Oil leaking from the seals'
    UNION ALL SELECT 'DEMO-RC-006', 'initial', 'chain', 'Chain and sprockets worn and noisy'
    UNION ALL SELECT 'DEMO-RC-007', 'initial', 'engine-block', 'Radiator leaks, engine runs hot'
    UNION ALL SELECT 'DEMO-RC-007', 'initial', 'tail', 'Small crack in the left side panel'
) AS d
JOIN demo_targets t ON t.chassis_number = d.chassis
JOIN inspections i ON i.motorcycle_id = t.motorcycle_id AND i.inspection_type = d.kind;

DROP TEMPORARY TABLE demo_targets;

-- Free photos from Wikimedia Commons. The licences need the credit to be shown.
-- A bike that already has a side photo keeps it.
INSERT IGNORE INTO motorcycle_photos (motorcycle_id, view, file_name, credit)
SELECT m.motorcycle_id, 'side', d.file_name, d.credit
FROM (
    SELECT 'DEMO-RC-001' AS chassis, 'demo/classic-350.jpg' AS file_name,
           'Billyinthedarbies, Wikimedia Commons, CC BY-SA 4.0' AS credit
    UNION ALL SELECT 'DEMO-RC-002', 'demo/r15.jpg',
           'Akshayanil919, Wikimedia Commons, CC BY-SA 4.0, number plate blurred'
    UNION ALL SELECT 'DEMO-RC-004', 'demo/shine.jpg', 'Perumalnadar, Wikimedia Commons, CC0'
    UNION ALL SELECT 'DEMO-RC-005', 'demo/pulsar-ns200.jpg', 'EEIM, Wikimedia Commons, CC BY-SA 4.0'
    UNION ALL SELECT 'DEMO-RC-006', 'demo/duke-200.jpg',
           'Harikrishnank8089, Wikimedia Commons, CC BY-SA 4.0, number plate blanked'
    UNION ALL SELECT 'DEMO-RC-007', 'demo/dominar-400.jpg', 'Ganesh Mohan T, Wikimedia Commons, CC BY-SA 4.0'
) AS d
JOIN motorcycles m ON m.chassis_number = d.chassis;

-- Make the sample colours match the photos
UPDATE motorcycles SET color = CASE chassis_number
        WHEN 'DEMO-RC-002' THEN 'Grey and red'
        WHEN 'DEMO-RC-004' THEN 'Black and red'
        WHEN 'DEMO-RC-005' THEN 'Black'
        WHEN 'DEMO-RC-006' THEN 'Orange and black'
    END
WHERE chassis_number IN ('DEMO-RC-002', 'DEMO-RC-004', 'DEMO-RC-005', 'DEMO-RC-006');

SELECT m.chassis_number, m.status,
       MAX(CASE WHEN i.inspection_type = 'initial' THEN i.condition_score END) AS before_score,
       MAX(CASE WHEN i.inspection_type = 'final' THEN i.condition_score END) AS after_score
FROM motorcycles m LEFT JOIN inspections i ON i.motorcycle_id = m.motorcycle_id
WHERE m.chassis_number LIKE 'DEMO-RC-%'
GROUP BY m.motorcycle_id ORDER BY m.chassis_number;
