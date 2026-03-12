const express = require('express');
const jwt = require('jsonwebtoken');
const sse = require('../utils/sse');

const router = express.Router();

const authenticateToken = (req, res, next) => {
  // Support token in Authorization header or as short-lived token in query param `token`
  let token = null;
  const authHeader = req.headers['authorization'];
  if (authHeader) token = authHeader.split(' ')[1];
  if (!token && req.query && req.query.token) token = req.query.token;
  if (!token) return res.status(401).json({ error: 'Access token required' });
  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user; next();
  });
};

router.get('/', authenticateToken, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  // send a ping to keep alive
  res.write('event: connected\n');
  res.write(`data: ${JSON.stringify({ message: 'connected' })}\n\n`);

  sse.addClient(res);

  req.on('close', () => {
    sse.removeClient(res);
  });
});

module.exports = router;
