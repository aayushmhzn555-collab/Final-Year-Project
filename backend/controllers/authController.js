
const db = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// CUSTOMER REGISTRATION
const register = async (req, res) => {
    try {
        const { full_name, email, password, phone } = req.body;

        // Validate required fields
        if (!full_name || !email || !password) {
            return res.status(400).json({
                message: "Name, email and password are required."
            });
        }

        const cleanName = full_name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanPhone = phone ? phone.trim() : null;

        if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                message: "Please provide a valid name and email."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters long."
            });
        }

        // Check duplicate email
        const [existingUsers] = await db.promise().execute(
            "SELECT user_id FROM users WHERE email = ?",
            [cleanEmail]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        // Get Customer role
        const [roles] = await db.promise().execute(
            "SELECT role_id FROM roles WHERE role_name = ?",
            ["Customer"]
        );

        if (roles.length === 0) {
            return res.status(500).json({
                message: "Customer role is not configured."
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Insert customer into database
        const [result] = await db.promise().execute(
            `INSERT INTO users
            (role_id, full_name, email, password_hash, phone)
            VALUES (?, ?, ?, ?, ?)`,
            [roles[0].role_id, cleanName, cleanEmail, passwordHash, cleanPhone]
        );

        return res.status(201).json({
            message: "Customer registered successfully.",
            user: {
                user_id: result.insertId,
                full_name: cleanName,
                email: cleanEmail,
                phone: cleanPhone,
                role: "Customer"
            }
        });

    } catch (error) {
        console.error("Registration error:", error.message);

        return res.status(500).json({
            message: "An error occurred during registration."
        });
    }
};


// LOGIN for every role. The login page also sends the role that was chosen:
// Customer, Mechanic or Admin.
const login = async (req, res) => {
    try {
        const { email, password, role } = req.body;

        // Validate required fields
        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        // Find user and role
        const [users] = await db.promise().execute(
            `SELECT u.user_id, u.full_name, u.email,
                    u.password_hash, u.status, r.role_name
             FROM users u
             JOIN roles r ON u.role_id = r.role_id
             WHERE u.email = ?`,
            [cleanEmail]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const user = users[0];

        // Check account status
        if (user.status !== "active") {
            return res.status(403).json({
                message: "Your account is inactive."
            });
        }

        // Compare password with stored hash
        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        // The real role comes from the database. The chosen one can only be
        // refused here, so choosing "Admin" never makes anyone an admin.
        // This is checked after the password, so a stranger cannot use it to
        // find out which emails belong to staff.
        if (role && role !== user.role_name) {
            return res.status(403).json({
                message: `This is not the right login for your account. Choose ${user.role_name}.`
            });
        }

        // Check JWT secret
        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                message: "Authentication is not configured."
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                user_id: user.user_id,
                role: user.role_name
            },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        return res.status(200).json({
            message: "Login successful.",
            token,
            user: {
                user_id: user.user_id,
                full_name: user.full_name,
                email: user.email,
                role: user.role_name
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            message: "An error occurred during login."
        });
    }
};


// EXPORT FUNCTIONS
module.exports = { register, login };
