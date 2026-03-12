const express = require('express');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

const router = express.Router();

// Middleware to verify token
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    req.userId = decoded.userId;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// Get login history
router.get('/', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('loginHistory');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Sort by most recent first and limit to last 50 entries
    const sortedHistory = user.loginHistory
      .sort((a, b) => new Date(b.loginAt) - new Date(a.loginAt))
      .slice(0, 50);

    res.json(sortedHistory);
  } catch (error) {
    console.error('Error fetching login history:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Clear login history (optional feature)
router.delete('/', verifyToken, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: { loginHistory: [] } },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'Login history cleared successfully' });
  } catch (error) {
    console.error('Error clearing login history:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
