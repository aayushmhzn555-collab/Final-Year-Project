-- Sample reconditioned bikes for local demos. Made-up data, not real listings.
-- Safe to run again: rows whose chassis number already exists are left alone.
-- To remove them: DELETE FROM motorcycles WHERE chassis_number LIKE 'DEMO-%';
INSERT INTO motorcycles
    (model_id, showroom_type, manufacture_year, color, mileage_km,
     price_npr, chassis_number, status, description)
SELECT mo.model_id, 'reconditioned', d.manufacture_year, d.color, d.mileage_km,
       d.price_npr, d.chassis_number, d.status, d.description
FROM (
    SELECT 'Royal Enfield' AS brand_name, 'Classic 350' AS model_name, 2020 AS manufacture_year,
           'Black' AS color, 24500 AS mileage_km, 385000 AS price_npr,
           'DEMO-RC-001' AS chassis_number, 'available' AS status,
           'Sample listing. Chain set and rear brake shoes replaced during reconditioning.' AS description
    UNION ALL SELECT 'Yamaha', 'R15', 2021, 'Racing Blue', 18200, 365000,
           'DEMO-RC-002', 'available',
           'Sample listing. New front tyre fitted and side fairing repainted.'
    UNION ALL SELECT 'Honda', 'Hornet 2.0', 2022, 'Red', 12800, 295000,
           'DEMO-RC-003', 'reserved',
           'Sample listing. General service completed with new engine oil and air filter.'
    UNION ALL SELECT 'Honda', 'Shine', 2019, 'Grey', 31600, 165000,
           'DEMO-RC-004', 'available',
           'Sample listing. Clutch plates and battery replaced during reconditioning.'
    UNION ALL SELECT 'Bajaj', 'Pulsar NS200', 2020, 'White', 27400, 245000,
           'DEMO-RC-005', 'available',
           'Sample listing. Front disc pads replaced and fork oil seals renewed.'
    UNION ALL SELECT 'KTM', 'Duke 200', 2021, 'Orange', 21900, 340000,
           'DEMO-RC-006', 'available',
           'Sample listing. New chain and sprocket set fitted.'
    -- Still being repaired, so customers must NOT see this one
    UNION ALL SELECT 'Bajaj', 'Dominar 400', 2020, 'Green', 29800, 395000,
           'DEMO-RC-007', 'in_repair',
           'Sample listing. Waiting for a replacement radiator.'
) AS d
JOIN motorcycle_brands b ON b.brand_name = d.brand_name
JOIN motorcycle_models mo ON mo.brand_id = b.brand_id AND mo.model_name = d.model_name
WHERE NOT EXISTS (
    SELECT 1 FROM motorcycles m WHERE m.chassis_number = d.chassis_number
);
