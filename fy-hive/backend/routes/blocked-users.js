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
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// Get list of blocked users
router.get('/', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId).populate('blockedUsers', 'username email profilePicture');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user.blockedUsers);
  } catch (error) {
    console.error('Error fetching blocked users:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Block a user
router.post('/:userId', verifyToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const blockerId = req.userId;

    if (userId === blockerId) {
      return res.status(400).json({ message: 'Cannot block yourself' });
    }

    const blocker = await User.findById(blockerId);
    const blockedUser = await User.findById(userId);

    if (!blocker || !blockedUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (blocker.blockedUsers.includes(userId)) {
      return res.status(400).json({ message: 'User already blocked' });
    }

    // Add to blocked users
    blocker.blockedUsers.push(userId);
    await blocker.save();

    // Remove from followers/following if applicable
    blocker.followers = blocker.followers.filter(id => id.toString() !== userId);
    blocker.following = blocker.following.filter(id => id.toString() !== userId);
    blockedUser.followers = blockedUser.followers.filter(id => id.toString() !== blockerId);
    blockedUser.following = blockedUser.following.filter(id => id.toString() !== blockerId);
    await blocker.save();
    await blockedUser.save();

    res.json({ message: 'User blocked successfully' });
  } catch (error) {
    console.error('Error blocking user:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Unblock a user
router.delete('/:userId', verifyToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const blockerId = req.userId;

    const blocker = await User.findById(blockerId);

    if (!blocker) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!blocker.blockedUsers.includes(userId)) {
      return res.status(400).json({ message: 'User not blocked' });
    }

    // Remove from blocked users
    blocker.blockedUsers = blocker.blockedUsers.filter(id => id.toString() !== userId);
    await blocker.save();

    res.json({ message: 'User unblocked successfully' });
  } catch (error) {
    console.error('Error unblocking user:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
