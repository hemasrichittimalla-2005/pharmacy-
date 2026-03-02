const express = require('express');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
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

// Use memory storage (no disk writes in test mode)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.jpg', '.jpeg', '.png'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Invalid file type. Only PDF, JPG, JPEG, PNG are allowed.'));
  }
});

// Upload prescription (stored in-memory)
router.post('/upload', requireAuth, upload.single('prescription'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  const prescription = db.prescriptions.create({
    userId: req.user._id,
    name: req.file.originalname,
    size: req.file.size,
    mimetype: req.file.mimetype,
    url: `[in-memory: ${req.file.originalname}]`
  });
  res.status(201).json(prescription);
});

// Get user's prescriptions
router.get('/', requireAuth, (req, res) => {
  res.json(db.prescriptions.findByUser(req.user._id));
});

// Delete prescription
router.delete('/:id', requireAuth, (req, res) => {
  const p = db.prescriptions.deleteById(req.params.id);
  if (!p) return res.status(404).json({ message: 'Prescription not found' });
  res.json({ message: 'Prescription deleted successfully' });
});

module.exports = router;