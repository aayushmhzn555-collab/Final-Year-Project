// The six areas a mechanic rates from 1 (bad) to 5 (like new), and the parts
// to check in each one. The part keys are also the names of the parts in the
// 3D bike (frontend/src/bike3d/bikeModel.js), so a click can find its area.
//
// The weights add up to 100. They are project assumptions: engine counts most
// because it costs the most to fix, then brakes and frame because of safety.
const INSPECTION_AREAS = [
    {
        key: "engine", label: "Engine", weight: 30,
        parts: [
            { key: "engine-block", label: "Engine block", check: "Oil leaks, noise when running" },
            { key: "cylinder", label: "Cylinder and head", check: "Cold start, smoke" },
            { key: "exhaust", label: "Exhaust", check: "Rust, loose joints" },
            { key: "chain", label: "Chain set", check: "Slack, worn teeth" }
        ]
    },
    {
        key: "brakes", label: "Brakes", weight: 20,
        parts: [
            { key: "front-brake", label: "Front brake", check: "Pad thickness, disc wear" },
            { key: "rear-brake", label: "Rear brake", check: "Pad or shoe thickness" },
            { key: "brake-lever", label: "Lever and pedal", check: "Firm feel, no sponge" }
        ]
    },
    {
        key: "body_frame", label: "Body and frame", weight: 20,
        parts: [
            { key: "tank", label: "Fuel tank", check: "Dents, rust inside" },
            { key: "frame", label: "Frame and handlebar", check: "Cracks, bends, weld marks" },
            { key: "seat", label: "Seat", check: "Tears, loose mounts" },
            { key: "tail", label: "Side panels and tail", check: "Cracks, missing clips" },
            { key: "mudguards", label: "Mudguards", check: "Cracks, rubbing" }
        ]
    },
    {
        key: "suspension", label: "Suspension", weight: 10,
        parts: [
            { key: "fork", label: "Front fork", check: "Oil on the tubes" },
            { key: "shocks", label: "Rear shocks", check: "Leaks, weak bounce" },
            { key: "swingarm", label: "Swingarm", check: "Side play" }
        ]
    },
    {
        key: "tyres", label: "Tyres", weight: 10,
        parts: [
            { key: "front-tyre", label: "Front tyre", check: "Tread depth, cracks" },
            { key: "rear-tyre", label: "Rear tyre", check: "Tread depth, cracks" },
            { key: "rims", label: "Wheels", check: "Bends, bearing play" }
        ]
    },
    {
        key: "electricals", label: "Electricals", weight: 10,
        parts: [
            { key: "headlight", label: "Headlight", check: "High and low beam" },
            { key: "meter", label: "Meter", check: "All lamps and numbers" },
            { key: "indicators", label: "Indicators", check: "All four blink" },
            { key: "tail-light", label: "Tail light", check: "Brake light works" },
            { key: "battery", label: "Battery", check: "Holds charge" }
        ]
    }
];

// Every part key with its name: { chain: "Chain set", ... }
const PART_LABELS = Object.fromEntries(
    INSPECTION_AREAS.flatMap((area) =>
        area.parts.map((part) => [part.key, part.label])
    )
);

// A bike can only be sold when every area is rated at least this much.
const PASS_RATING = 3;

// ratings: { engine: 4, brakes: 5, ... } -> score out of 100
// Example: engine 4 out of 5 earns 4/5 of its 30 points = 24.
const calculateConditionScore = (ratings) =>
    INSPECTION_AREAS.reduce(
        (total, area) => total + area.weight * ratings[area.key],
        0
    ) / 5;

module.exports = {
    INSPECTION_AREAS,
    PART_LABELS,
    PASS_RATING,
    calculateConditionScore
};
