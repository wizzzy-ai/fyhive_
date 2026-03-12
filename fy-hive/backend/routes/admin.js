const express = require('express');
const User = require('../models/User');

const router = express.Router();

// GET /api/admin/users - Get all users
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({}, '-password -resetToken -resetTokenExpiry -verificationToken -tokenExpiry').sort({ createdAt: -1 });
    res.json({ users });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Error fetching users' });
  }
});

// PUT /api/admin/users/:userId/verify - Toggle user verification
router.put('/users/:userId/verify', async (req, res) => {
  try {
    const { userId } = req.params;
    const { verified } = req.body;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.verified = verified;
    await user.save();

    res.json({
      message: `User ${verified ? 'verified' : 'unverified'} successfully`,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        verified: user.verified
      }
    });
  } catch (error) {
    console.error('Error updating user verification:', error);
    res.status(500).json({ error: 'Error updating user verification' });
  }
});

module.exports = router;
