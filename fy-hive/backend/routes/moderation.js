const express = require('express');
const jwt = require('jsonwebtoken');
const Report = require('../models/Report');
const Post = require('../models/Post');
const User = require('../models/User');
const sse = require('../utils/sse');
const adminOnly = require('../middleware/admin');

const router = express.Router();

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// POST /api/moderation/report - create a report for a post
router.post('/report', authenticateToken, async (req, res) => {
  try {
    const { postId, reason, details } = req.body;
    if (!postId || !reason) return res.status(400).json({ error: 'postId and reason required' });

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const report = new Report({ reporter: req.user.userId, post: postId, reason, details });
    await report.save();

    // notify admins via SSE
    sse.sendEvent('report_created', { reportId: report._id, postId, reporter: req.user.userId, reason });

    res.status(201).json({ message: 'Report submitted', reportId: report._id });
  } catch (err) {
    console.error('Report error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/moderation/reports - list reports (admin only)
router.get('/reports', authenticateToken, adminOnly, async (req, res) => {
  try {
    const reports = await Report.find().populate('reporter', 'username profilePicture').populate('post', 'text user').sort({ createdAt: -1 }).limit(200);
    res.json(reports);
  } catch (err) {
    console.error('Fetch reports error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/moderation/reports/:id/resolve - resolve report (admin only). Optional action in body: delete_post
router.post('/reports/:id/resolve', authenticateToken, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body;
    const report = await Report.findById(id).populate('post');
    if (!report) return res.status(404).json({ error: 'Report not found' });

    report.status = 'resolved';
    report.resolvedBy = req.user.userId;
    report.resolvedAt = new Date();
    await report.save();

    if (action === 'delete_post' && report.post) {
      try {
        await Post.findByIdAndDelete(report.post._id);
        sse.sendEvent('post_deleted', { postId: report.post._id });
      } catch (delErr) {
        console.warn('Error deleting reported post:', delErr);
      }
    }

    sse.sendEvent('report_resolved', { reportId: report._id, resolvedBy: req.user.userId });
    res.json({ message: 'Report resolved' });
  } catch (err) {
    console.error('Resolve report error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
