
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());

const corsOrigins = (process.env.CORS_ORIGIN || process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: corsOrigins,
  credentials: true
}));

// Middleware for JWT Authentication
const authenticate = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).send('Access Denied');
  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET || 'secret_key');
    req.user = verified;
    next();
  } catch (err) {
    res.status(400).send('Invalid Token');
  }
};

// API ROUTES
app.post('/api/auth/register', async (req, res) => {
  // Logic for hashing password and saving to MongoDB
  res.json({ message: "User registered" });
});

app.post('/api/tenders', authenticate, async (req, res) => {
  // Check if role is NEEDER
  // Save Tender to DB
  res.json({ success: true });
});

app.post('/api/bids', authenticate, async (req, res) => {
  // Check if deadline passed
  // Save Bid to DB (unique per tender/vendor)
  res.json({ success: true });
});

app.post('/api/tenders/:id/evaluate', authenticate, async (req, res) => {
  // 1. Fetch Tender and Bids
  // 2. Call Gemini API for each bid
  // 3. Update Bid status to EVALUATED
  res.json({ status: "Evaluated" });
});

// Start Server
const PORT = process.env.PORT || 5000;
// mongoose.connect(process.env.MONGODB_URI).then(() => app.listen(PORT));
app.listen(PORT, () => {
  console.log(`Backend listening on port ${PORT}`);
});
