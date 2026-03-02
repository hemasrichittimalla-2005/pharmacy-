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

// Get all orders (admin only)
router.get('/', requireAdmin, (req, res) => {
  const allOrders = db.orders.find().map(o => ({
    ...o,
    userDetails: db.users.findById(o.user) ? { name: db.users.findById(o.user).name, email: db.users.findById(o.user).email } : null,
    itemsDetails: o.items.map(i => ({ ...i, medicine: db.medicines.findById(i.medicine) }))
  }));
  res.json(allOrders);
});

// Get current user's orders
router.get('/user', requireAuth, (req, res) => {
  const userOrders = db.orders.findByUser(req.user._id).map(o => ({
    ...o,
    itemsDetails: o.items.map(i => ({ ...i, medicine: db.medicines.findById(i.medicine) }))
  }));
  res.json(userOrders);
});

// Get single order
router.get('/:id', requireAuth, (req, res) => {
  const order = db.orders.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (order.user !== req.user._id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied' });
  }
  res.json({ ...order, itemsDetails: order.items.map(i => ({ ...i, medicine: db.medicines.findById(i.medicine) })) });
});

// Create order
router.post('/', requireAuth, (req, res) => {
  const { items, deliveryDetails, paymentDetails } = req.body;
  if (!items || items.length === 0) return res.status(400).json({ message: 'No items in order' });

  let total = 0;
  for (const item of items) {
    const medicine = db.medicines.findById(item.medicine);
    if (!medicine) return res.status(400).json({ message: `Medicine ${item.medicine} not found` });
    if (medicine.stock < item.quantity) return res.status(400).json({ message: `Insufficient stock for ${medicine.name}` });
    total += medicine.price * item.quantity;
    db.medicines.updateById(medicine._id, { stock: medicine.stock - item.quantity });
  }

  const order = db.orders.create({ user: req.user._id, items, total, deliveryDetails, paymentDetails, status: 'pending' });
  res.status(201).json(order);
});

// Update order status (admin)
router.patch('/:id/status', requireAdmin, (req, res) => {
  const order = db.orders.updateStatus(req.params.id, req.body.status);
  if (!order) return res.status(404).json({ message: 'Order not found' });
  res.json(order);
});

module.exports = router;