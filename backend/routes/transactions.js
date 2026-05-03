const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { queryAll, queryOne, run } = require('../db');
const { categorize } = require('../categorizer');

// POST /api/transactions
router.post('/', (req, res) => {
  try {
    const { amount, type, merchant, upi_id, bank, txn_id, raw_sms, timestamp } = req.body;

    if (!amount || !type || !timestamp) {
      return res.status(400).json({ error: 'amount, type and timestamp are required' });
    }
    if (!['debit', 'credit'].includes(type)) {
      return res.status(400).json({ error: 'type must be debit or credit' });
    }

    if (txn_id) {
      const existing = queryOne('SELECT id FROM transactions WHERE txn_id = ?', [txn_id]);
      if (existing) {
        return res.status(409).json({ error: 'Transaction already exists', id: existing.id });
      }
    }

    const id = uuidv4();
    const category = categorize(merchant, raw_sms);

    run(
      `INSERT INTO transactions (id, amount, type, merchant, upi_id, bank, txn_id, raw_sms, category, timestamp)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, parseFloat(amount), type, merchant || null, upi_id || null, bank || null,
       txn_id || null, raw_sms || null, category, timestamp]
    );

    res.status(201).json({ success: true, id, category });
  } catch (err) {
    console.error('Error adding transaction:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/transactions
router.get('/', (req, res) => {
  try {
    const { type, category, search, limit = 100, offset = 0, from, to } = req.query;

    let query = 'SELECT * FROM transactions WHERE 1=1';
    const params = [];

    if (type)     { query += ' AND type = ?';      params.push(type); }
    if (category) { query += ' AND category = ?';  params.push(category); }
    if (from)     { query += ' AND timestamp >= ?'; params.push(from); }
    if (to)       { query += ' AND timestamp <= ?'; params.push(to); }
    if (search) {
      query += ' AND (merchant LIKE ? OR upi_id LIKE ? OR bank LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const countResult = queryOne(query.replace('SELECT *', 'SELECT COUNT(*) as total'), params);
    const total = countResult ? (countResult.total || 0) : 0;

    query += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';
    const transactions = queryAll(query, [...params, parseInt(limit), parseInt(offset)]);

    res.json({ total, transactions });
  } catch (err) {
    console.error('Error fetching transactions:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/transactions/:id
router.delete('/:id', (req, res) => {
  try {
    const existing = queryOne('SELECT id FROM transactions WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Transaction not found' });
    run('DELETE FROM transactions WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
