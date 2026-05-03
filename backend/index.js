require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initDb } = require('./db');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY || 'upi-tracker-secret-key-2024';

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// API Key auth (skip health check)
app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next();
  const key = req.headers['x-api-key'] || req.query.api_key;
  if (!key || key !== API_KEY) return res.status(401).json({ error: 'Invalid or missing API key' });
  next();
});

app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/analytics',    require('./routes/analytics'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'UPI Expense Tracker API is running', timestamp: new Date().toISOString() });
});

// Serve the frontend web dashboard
app.use(express.static(path.join(__dirname, '../frontend')));

app.use((req, res) => res.status(404).json({ error: 'Endpoint not found' }));

// Start only after DB is ready
initDb().then(() => {
  app.listen(PORT, () => {
    console.log('');
    console.log('🚀 UPI Expense Tracker Backend Started!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📡 Server: http://localhost:${PORT}`);
    console.log(`🔑 API Key: ${API_KEY}`);
    console.log(`📊 Dashboard: http://localhost:${PORT}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});
