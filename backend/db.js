const mysql = require('mysql2');
const dotenv = require('dotenv');

dotenv.config();

// Create a connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Promisify for use with async/await
const promisePool = pool.promise();

// Function to initialize the table structure
const initDb = async () => {
    try {
        // Schema matches PDF requirements (Date, Open, High, Low, Price/Close, Change %)
        const createTableQuery = `
            CREATE TABLE IF NOT EXISTS exchange_rates (
                id INT AUTO_INCREMENT PRIMARY KEY,
                currency_pair VARCHAR(10) NOT NULL,
                rate_date DATE NOT NULL,
                open_price DECIMAL(10, 5),
                high_price DECIMAL(10, 5),
                low_price DECIMAL(10, 5),
                close_price DECIMAL(10, 5),
                change_percent DECIMAL(10, 5),
                UNIQUE KEY unique_rate (currency_pair, rate_date)
            );
        `;
        await promisePool.query(createTableQuery);
        console.log("Database table 'exchange_rates' checked/created successfully.");
    } catch (error) {
        console.error("Error initializing database:", error);
    }
};

// Run initialization immediately on require
initDb();

module.exports = promisePool;