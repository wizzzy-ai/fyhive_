const express = require('express');
const User = require('../models/User');
const { generateUsernameSuggestions } = require('../utils/usernameUtils');

const router = express.Router();

// GET /api/suggestions?email=<email>
router.get('/', async (req, res) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Extract username from email (before @)
    const baseUsername = email.split('@')[0];

    // Generate suggestions
    const suggestions = await generateUsernameSuggestions(baseUsername);

    res.json({ suggestions });
  } catch (error) {
    console.error('Error generating suggestions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
