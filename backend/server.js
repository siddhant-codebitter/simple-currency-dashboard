const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const db = require('./db');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());

// Setup Socket.io for Real-time capabilities (PDF Requirement)
const io = new Server(server, {
    cors: {
        origin: "http://localhost:5173", // Standard Vite port
        methods: ["GET", "POST"]
    }
});

// --- API ROUTES ---

// 1. Get List of Available Currencies [cite: 68]
app.get('/api/currencies', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT DISTINCT currency_pair FROM exchange_rates ORDER BY currency_pair');
        const pairs = rows.map(r => r.currency_pair);
        res.json(pairs);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Get Rates for a specific pair (with timeframe filtering) [cite: 66]
app.get('/api/rates/:pair', async (req, res) => {
    const { pair } = req.params;
    // Optional: Add logic here to filter by date range based on "timeframe" query param (1M, 1Y, etc)
    // For now, we return all data sorted by date for the chart
    try {
        const query = `
            SELECT 
                rate_date as date, 
                open_price as open, 
                high_price as high, 
                low_price as low, 
                close_price as close,
                change_percent 
            FROM exchange_rates 
            WHERE currency_pair = ? 
            ORDER BY rate_date ASC
        `;
        const [rows] = await db.query(query, [pair]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. Get Specific Historical Date [cite: 67]
app.get('/api/rates/historical/:pair/:date', async (req, res) => {
    const { pair, date } = req.params;
    try {
        const [rows] = await db.query(
            'SELECT * FROM exchange_rates WHERE currency_pair = ? AND rate_date = ?', 
            [pair, date]
        );
        res.json(rows[0] || {});
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- SOCKET CONNECTION ---
io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);
    
    // Placeholder: In a real scenario, you might emit new price updates here
    // based on a timer or external webhook
    
    socket.on('disconnect', () => {
        console.log('Client disconnected');
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});