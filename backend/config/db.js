const mysql = require("mysql2");
require("dotenv").config();

// Settings shared by both connection modes
const connectionOptions = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

// Prefer the local MySQL Unix socket: it never leaves the machine, so
// caching_sha2_password can authenticate securely without RSA key retrieval.
// Fall back to TCP (host/port) when no socket path is configured.
if (process.env.DB_SOCKET_PATH) {
    connectionOptions.socketPath = process.env.DB_SOCKET_PATH;
} else {
    connectionOptions.host = process.env.DB_HOST;
    connectionOptions.port = Number(process.env.DB_PORT) || 3306;
}

// A pool replaces broken connections automatically,
// unlike a single shared connection that stays closed after an error.
const db = mysql.createPool(connectionOptions);

// Check the database once at startup so problems are visible immediately
db.getConnection((err, connection) => {
    if (err) {
        console.error("MySQL connection failed:", err.message);
        return;
    }

    const mode = process.env.DB_SOCKET_PATH ? "Unix socket" : "TCP";
    console.log(`MySQL connected successfully via ${mode}!`);
    connection.release();
});

module.exports = db;
