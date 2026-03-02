const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'pharmago-secret';

function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ message: 'No token provided' });
  try {
    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = db.users.findById(decoded.userId);
    if (!user) return res.status(401).json({ message: 'User not found' });
    req.user = user;
    next();
  } catch { res.status(401).json({ message: 'Invalid token' }); }
}

function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin access required' });
    next();
  });
}

// Get all medicines (with optional filter/search)
router.get('/', (req, res) => {
  const { category, search } = req.query;
  let results = db.medicines.find();
  if (category && category !== 'all') {
    results = results.filter(m => m.category.toLowerCase() === category.toLowerCase());
  }
  if (search) {
    const s = search.toLowerCase();
    results = results.filter(m => m.name.toLowerCase().includes(s) || m.description.toLowerCase().includes(s));
  }
  res.json(results);
});

// Get single medicine
router.get('/:id', (req, res) => {
  const medicine = db.medicines.findById(req.params.id);
  if (!medicine) return res.status(404).json({ message: 'Medicine not found' });
  res.json(medicine);
});

// Create medicine (admin)
router.post('/', requireAdmin, (req, res) => {
  const medicine = db.medicines.create(req.body);
  res.status(201).json(medicine);
});

// Update medicine (admin)
router.put('/:id', requireAdmin, (req, res) => {
  const medicine = db.medicines.updateById(req.params.id, req.body);
  if (!medicine) return res.status(404).json({ message: 'Medicine not found' });
  res.json(medicine);
});

// Delete medicine (admin)
router.delete('/:id', requireAdmin, (req, res) => {
  const medicine = db.medicines.deleteById(req.params.id);
  if (!medicine) return res.status(404).json({ message: 'Medicine not found' });
  res.json({ message: 'Medicine deleted successfully' });
});

module.exports = router;