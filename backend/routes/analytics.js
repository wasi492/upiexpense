const express = require('express');
const router = express.Router();
const { queryAll, queryOne } = require('../db');

// GET /api/analytics/summary
router.get('/summary', (req, res) => {
  try {
    const debits  = queryOne(`SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'debit'`);
    const credits = queryOne(`SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'credit'`);
    const count   = queryOne(`SELECT COUNT(*) as total FROM transactions`);
    const avg     = queryOne(`SELECT COALESCE(AVG(amount), 0) as avg FROM transactions WHERE type = 'debit'`);

    const spent    = parseFloat((debits?.total  || 0).toFixed(2));
    const received = parseFloat((credits?.total || 0).toFixed(2));

    res.json({
      totalSpent: spent,
      totalReceived: received,
      netBalance: parseFloat((received - spent).toFixed(2)),
      transactionCount: count?.total || 0,
      avgTransactionAmount: parseFloat((avg?.avg || 0).toFixed(2))
    });
  } catch (err) {
    console.error('Summary error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/analytics/by-category
router.get('/by-category', (req, res) => {
  try {
    const rows = queryAll(`
      SELECT category, SUM(amount) as total, COUNT(*) as count, type
      FROM transactions
      GROUP BY category, type
      ORDER BY total DESC
    `);

    const map = {};
    for (const row of rows) {
      if (!map[row.category]) map[row.category] = { category: row.category, debit: 0, credit: 0, count: 0 };
      map[row.category][row.type] += parseFloat((row.total || 0).toFixed(2));
      map[row.category].count += row.count;
    }
    res.json(Object.values(map));
  } catch (err) {
    console.error('By-category error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/analytics/by-month
router.get('/by-month', (req, res) => {
  try {
    const rows = queryAll(`
      SELECT strftime('%Y-%m', timestamp) as month, type, SUM(amount) as total, COUNT(*) as count
      FROM transactions
      GROUP BY month, type
      ORDER BY month ASC
    `);

    const map = {};
    for (const row of rows) {
      if (!map[row.month]) map[row.month] = { month: row.month, debit: 0, credit: 0, count: 0 };
      map[row.month][row.type] += parseFloat((row.total || 0).toFixed(2));
      map[row.month].count += row.count;
    }
    res.json(Object.values(map));
  } catch (err) {
    console.error('By-month error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/analytics/by-day (last 30 days)
router.get('/by-day', (req, res) => {
  try {
    const rows = queryAll(`
      SELECT strftime('%Y-%m-%d', timestamp) as day, type, SUM(amount) as total, COUNT(*) as count
      FROM transactions
      WHERE timestamp >= datetime('now', '-30 days')
      GROUP BY day, type
      ORDER BY day ASC
    `);

    const map = {};
    for (const row of rows) {
      if (!map[row.day]) map[row.day] = { day: row.day, debit: 0, credit: 0, count: 0 };
      map[row.day][row.type] += parseFloat((row.total || 0).toFixed(2));
      map[row.day].count += row.count;
    }
    res.json(Object.values(map));
  } catch (err) {
    console.error('By-day error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/analytics/top-merchants
router.get('/top-merchants', (req, res) => {
  try {
    const rows = queryAll(`
      SELECT COALESCE(merchant, 'Unknown') as merchant,
             SUM(amount) as total, COUNT(*) as count, category
      FROM transactions
      WHERE type = 'debit' AND merchant IS NOT NULL AND merchant != ''
      GROUP BY merchant
      ORDER BY total DESC
      LIMIT 10
    `);
    res.json(rows.map(r => ({ ...r, total: parseFloat((r.total || 0).toFixed(2)) })));
  } catch (err) {
    console.error('Top-merchants error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
