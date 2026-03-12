const express = require('express');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

const router = express.Router();

// Simple user search for mention autocomplete
router.get('/', async (req, res) => {
  try {
    const q = req.query.query || req.query.q || '';
    if (!q.trim()) return res.json([]);
    const regex = new RegExp('^' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const users = await User.find({ username: regex }).limit(10).select('username profilePicture');
    res.json(users.map(u => ({ username: u.username, profilePicture: u.profilePicture })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
