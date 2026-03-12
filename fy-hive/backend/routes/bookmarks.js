const express = require('express');
const jwt = require('jsonwebtoken');
const BookmarkFolder = require('../models/BookmarkFolder');

const router = express.Router();

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Access token required' });

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user; next();
  });
};

// GET /api/bookmarks/folders
router.get('/folders', authenticateToken, async (req, res) => {
  try {
    const folders = await BookmarkFolder.find({ user: req.user.userId }).sort({ createdAt: -1 });
    res.json(folders);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Internal server error' }); }
});

// POST /api/bookmarks/folders - create
router.post('/folders', authenticateToken, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: 'Name required' });
    const folder = new BookmarkFolder({ user: req.user.userId, name: name.trim() });
    await folder.save();
    res.status(201).json(folder);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Internal server error' }); }
});

// POST /api/bookmarks/folders/:id/save - save post into folder
router.post('/folders/:id/save', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params; const { postId } = req.body;
    const folder = await BookmarkFolder.findOne({ _id: id, user: req.user.userId });
    if (!folder) return res.status(404).json({ error: 'Folder not found' });
    if (!postId) return res.status(400).json({ error: 'postId required' });
    if (!folder.posts.includes(postId)) folder.posts.push(postId);
    await folder.save();
    res.json({ message: 'Saved' });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Internal server error' }); }
});

module.exports = router;
