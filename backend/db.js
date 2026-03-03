// ============================================================
// In-Memory Database (Test Mode — no MongoDB required)
// ============================================================
const bcrypt = require('bcryptjs');

let idCounter = 1;
const newId = () => String(idCounter++);

// ---- Seed Data ----

const medicines = [
  { _id: '1', name: 'Paracetamol 500mg', category: 'Pain Relief', price: 5.99, stock: 100, description: 'Effective pain reliever and fever reducer.', requiresPrescription: false, manufacturer: 'PharmaCorp', image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?q=80&w=600&auto=format&fit=crop' },
  { _id: '2', name: 'Amoxicillin 250mg', category: 'Antibiotics', price: 12.49, stock: 60, description: 'Broad-spectrum antibiotic for bacterial infections.', requiresPrescription: true, manufacturer: 'MediLab', image: 'https://images.unsplash.com/photo-1550572017-ed20027f5198?q=80&w=600&auto=format&fit=crop' },
  { _id: '3', name: 'Cetirizine 10mg', category: 'Antihistamines', price: 8.25, stock: 80, description: 'Non-drowsy allergy relief tablet.', requiresPrescription: false, manufacturer: 'AllerCare', image: 'https://images.unsplash.com/photo-1576071804486-b8bc22106fed?q=80&w=600&auto=format&fit=crop' },
  { _id: '4', name: 'Metformin 500mg', category: 'Diabetes', price: 9.99, stock: 50, description: 'First-line medication for type 2 diabetes.', requiresPrescription: true, manufacturer: 'DiabCare', image: 'https://images.unsplash.com/photo-1631549916768-4119b2e5f926?q=80&w=600&auto=format&fit=crop' },
  { _id: '5', name: 'Omeprazole 20mg', category: 'Digestive Health', price: 11.50, stock: 70, description: 'Reduces stomach acid for heartburn treatment.', requiresPrescription: false, manufacturer: 'GastroMed', image: 'https://images.unsplash.com/photo-1628771065518-0d82f1938462?q=80&w=600&auto=format&fit=crop' },
  { _id: '6', name: 'Ibuprofen 400mg', category: 'Pain Relief', price: 6.75, stock: 90, description: 'Anti-inflammatory and pain relief medication.', requiresPrescription: false, manufacturer: 'PharmaCorp', image: 'https://images.unsplash.com/photo-1618216168307-a006c6e7a256?q=80&w=600&auto=format&fit=crop' },
  { _id: '7', name: 'Vitamin C 1000mg', category: 'Vitamins', price: 7.00, stock: 200, description: 'Immune system booster and antioxidant.', requiresPrescription: false, manufacturer: 'NutriPlus', image: 'https://images.unsplash.com/photo-1616671285410-b98402127271?q=80&w=600&auto=format&fit=crop' },
  { _id: '8', name: 'Atorvastatin 10mg', category: 'Cardiovascular', price: 14.99, stock: 45, description: 'Statin medication for lowering cholesterol.', requiresPrescription: true, manufacturer: 'HeartWell', image: 'https://images.unsplash.com/photo-1587854692152-cbe660dbbb88?q=80&w=600&auto=format&fit=crop' },
];

// Pre-hashed password for "admin123" and "user123"
const ADMIN_PASS_HASH = bcrypt.hashSync('admin123', 10);
const USER_PASS_HASH = bcrypt.hashSync('user123', 10);

const users = [
  { _id: 'u1', name: 'Admin User', email: 'admin@pharmago.com', password: ADMIN_PASS_HASH, role: 'admin', phone: '555-0001', address: '1 Admin Lane', prescriptions: [] },
  { _id: 'u2', name: 'John Doe', email: 'user@pharmago.com', password: USER_PASS_HASH, role: 'user', phone: '555-0002', address: '42 Main St', prescriptions: [] },
];

const orders = [];
const prescriptions = [];

// ---- Helper CRUD functions ----

const db = {
  // Users
  users: {
    findOne: (pred) => users.find(pred) || null,
    findById: (id) => users.find(u => u._id === id) || null,
    create: (data) => { const u = { _id: newId(), prescriptions: [], ...data }; users.push(u); return u; },
    save: (user) => { const idx = users.findIndex(u => u._id === user._id); if (idx !== -1) users[idx] = user; return user; },
  },
  // Medicines
  medicines: {
    find: (pred) => (pred ? medicines.filter(pred) : [...medicines]),
    findById: (id) => medicines.find(m => m._id === id) || null,
    create: (data) => { const m = { _id: newId(), ...data }; medicines.push(m); return m; },
    updateById: (id, data) => {
      const idx = medicines.findIndex(m => m._id === id);
      if (idx === -1) return null;
      medicines[idx] = { ...medicines[idx], ...data };
      return medicines[idx];
    },
    deleteById: (id) => {
      const idx = medicines.findIndex(m => m._id === id);
      if (idx === -1) return null;
      return medicines.splice(idx, 1)[0];
    },
  },
  // Orders
  orders: {
    find: () => [...orders],
    findByUser: (userId) => orders.filter(o => o.user === userId),
    findById: (id) => orders.find(o => o._id === id) || null,
    create: (data) => { const o = { _id: newId(), createdAt: new Date(), status: 'pending', ...data }; orders.push(o); return o; },
    updateStatus: (id, status) => {
      const o = orders.find(o => o._id === id);
      if (o) o.status = status;
      return o;
    },
  },
  // Prescriptions (stored in-memory, separate from user object for simplicity)
  prescriptions: {
    findByUser: (userId) => prescriptions.filter(p => p.userId === userId),
    create: (data) => { const p = { _id: newId(), uploadDate: new Date(), ...data }; prescriptions.push(p); return p; },
    deleteById: (id) => {
      const idx = prescriptions.findIndex(p => p._id === id);
      if (idx === -1) return null;
      return prescriptions.splice(idx, 1)[0];
    },
  },
};

module.exports = db;
