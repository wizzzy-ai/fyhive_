const express = require('express');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const Post = require('../models/Post');
const User = require('../models/User');
const Notification = require('../models/Notification');
const Report = require('../models/Report');

const router = express.Router();
const sse = require('../utils/sse');
const NodeCache = require('node-cache');
const rankingCache = new NodeCache({ stdTTL: 15 }); // 15s cache for ranking
const adminOnly = require('../middleware/admin');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, '../uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/');
    if (!ok) return cb(new Error('Only image/video uploads are allowed'));
    cb(null, true);
  }
});
const composeLimiter = new Map();
const COMPOSE_WINDOW_MS = 60 * 1000;
const COMPOSE_MAX = 8;

const sanitizeText = (value = '') => (
  String(value)
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/on\w+\s*=\s*['"][^'"]*['"]/gi, '')
    .replace(/[<>]/g, '')
    .trim()
);

const extractMentions = (text = '') => {
  const matches = String(text).match(/@([a-zA-Z0-9_]+)/g) || [];
  return Array.from(new Set(matches.map((m) => m.replace('@', '').toLowerCase())));
};

const isSuspiciousText = (text = '') => /(kill yourself|hate\s+speech|terror|suicide|violence)/i.test(text);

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

const validateMutationRequest = (req, res, next) => {
  const origin = req.headers.origin;
  if (origin && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return res.status(403).json({ error: 'Blocked origin for mutation request' });
  }
  next();
};

const applyComposeRateLimit = (req, res, next) => {
  const userId = req.user?.userId;
  if (!userId) return next();
  const now = Date.now();
  const key = String(userId);
  const queue = composeLimiter.get(key) || [];
  const recent = queue.filter((ts) => now - ts < COMPOSE_WINDOW_MS);
  if (recent.length >= COMPOSE_MAX) {
    return res.status(429).json({ error: 'Too many compose actions. Please wait a minute.' });
  }
  recent.push(now);
  composeLimiter.set(key, recent);
  next();
};

// GET /api/posts - Get posts (own or specific user's posts)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { userId, filter, topic, page = 1, limit = 10, variant } = req.query;
    const parsedLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const parsedPage = Math.max(1, parseInt(page, 10) || 1);

    // Prevent caching on client and server
    res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');

    const q = {};
    if (userId) q.user = userId;
    if (topic) q.tags = topic;

    // Personalization: following filter
    if (filter === 'following') {
      const user = await User.findById(req.user.userId);
      const following = user.following || [];
      q.user = { $in: [...following, req.user.userId] };
    }

    const me = await User.findById(req.user.userId).select('following blockedUsers hiddenPosts mutedKeywords adPersonalizationOptOut');
    if (!me) return res.status(404).json({ error: 'User not found' });
    const blockedSet = new Set((me.blockedUsers || []).map((id) => id.toString()));
    const hiddenSet = new Set((me.hiddenPosts || []).map((id) => id.toString()));
    const mutedKeywords = (me.mutedKeywords || []).map((k) => String(k).toLowerCase()).filter(Boolean);

    let query = Post.find(q).populate('user', 'username profilePicture verified');

    // Sorting: latest or top
    if (filter === 'top') {
      // top by likes + comments + reactions
      query = query.sort({ createdAt: -1 });
    } else {
      query = query.sort({ createdAt: -1 });
    }

    const skip = (parsedPage - 1) * parsedLimit;
    query = query.skip(skip).limit(parsedLimit);

    const cacheKey = `posts:${filter||'all'}:${topic||''}:page${parsedPage}:limit${parsedLimit}:u:${req.user.userId}:${variant||'auto'}`;
    const cached = rankingCache.get(cacheKey);
    if (cached) return res.json(cached);

    const posts = await query.exec();
    const followingSet = new Set((me.following || []).map((id) => id.toString()));
    const isEngagementVariant = (variant === 'engagement_boost')
      || (!variant && (req.user.userId.charCodeAt(0) % 2 === 1));

    // Map interactions
    let postsWithInteractions = posts
      .filter((post) => {
        const authorId = post.user?._id?.toString();
        if (!authorId) return false;
        if (blockedSet.has(authorId)) return false;
        if (hiddenSet.has(post._id.toString())) return false;

        const visibility = post.visibility || 'public';
        if (visibility === 'private' && authorId !== req.user.userId) return false;
        if (visibility === 'followers_only' && authorId !== req.user.userId && !followingSet.has(authorId)) return false;
        if (visibility === 'custom' && authorId !== req.user.userId) {
          const allowed = new Set((post.visibilityUsers || []).map((id) => id.toString()));
          if (!allowed.has(req.user.userId)) return false;
        }
        if (mutedKeywords.length) {
          const txt = `${post.text || ''} ${(post.tags || []).join(' ')}`.toLowerCase();
          if (mutedKeywords.some((kw) => kw && txt.includes(kw))) return false;
        }
        return true;
      })
      .map(post => ({
      ...post.toObject(),
      isLiked: post.likes.includes(req.user.userId),
      isSaved: post.saves.includes(req.user.userId),
      isSponsored: !!post.sponsored,
      reactionCounts: (post.reactions || []).reduce((acc, r) => { acc[r.emoji] = (acc[r.emoji]||0)+1; return acc; }, {}),
      myReaction: (post.reactions || []).find(r => r.user.toString() === req.user.userId)?.emoji || null
    }));

    // If filter 'top', sort in-memory by engagement
    if (filter === 'top') {
      postsWithInteractions.sort((a,b) => {
        const scoreA = (a.likes?.length||0) + (a.comments?.length||0) + Object.values(a.reactionCounts||{}).reduce((s,v)=>s+v,0);
        const scoreB = (b.likes?.length||0) + (b.comments?.length||0) + Object.values(b.reactionCounts||{}).reduce((s,v)=>s+v,0);
        return scoreB - scoreA;
      });
    }
    if (isEngagementVariant) {
      postsWithInteractions = postsWithInteractions.sort((a, b) => {
        const av = (a.analytics?.engagements || 0) + (a.likes?.length || 0) * 2 + (a.comments?.length || 0) * 3;
        const bv = (b.analytics?.engagements || 0) + (b.likes?.length || 0) * 2 + (b.comments?.length || 0) * 3;
        return bv - av;
      });
    }

    // Inject one sponsored post slot every 8 items if user did not opt out.
    if (!me.adPersonalizationOptOut && postsWithInteractions.length >= 6) {
      const sponsoredCandidate = postsWithInteractions.find((p) => p.sponsored);
      if (sponsoredCandidate) {
        postsWithInteractions = postsWithInteractions.filter((p) => p._id.toString() !== sponsoredCandidate._id.toString());
        const slot = Math.min(7, postsWithInteractions.length);
        postsWithInteractions.splice(slot, 0, { ...sponsoredCandidate, sponsoredSlot: true });
      }
    }

    const weighted = postsWithInteractions.map(p => ({
      ...p,
      rankVariant: isEngagementVariant ? 'engagement_boost' : 'control',
      rankingScore: (p.likes?.length||0) * 2 + (p.comments?.length||0) * 3 + (Object.values(p.reactionCounts||{}).reduce((s,v)=>s+v,0)) * 1.5
    }));
    rankingCache.set(cacheKey, weighted);
    res.json(weighted);
  } catch (error) {
    console.error('Posts fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts - Create a new post
router.post('/', authenticateToken, validateMutationRequest, applyComposeRateLimit, upload.array('files', 10), async (req, res) => {
  try {
    const text = sanitizeText(req.body?.text || '');
    const visibility = ['public', 'followers_only', 'private', 'custom'].includes(req.body?.visibility)
      ? req.body.visibility
      : 'public';
    const visibilityUsers = Array.isArray(req.body?.visibilityUsers)
      ? req.body.visibilityUsers
      : (req.body?.visibilityUsers ? String(req.body.visibilityUsers).split(',') : []);
    const tagsRaw = Array.isArray(req.body?.['tags[]']) ? req.body['tags[]'] : (req.body?.['tags[]'] ? [req.body['tags[]']] : []);
    const tags = Array.from(new Set(tagsRaw.map((t) => String(t).trim().toLowerCase()).filter(Boolean)));
    const mentionUsernames = extractMentions(text);
    const files = req.files ? req.files.map(file => ({
      path: file.path.substring(3), // Remove '../' prefix to make path relative to static route
      mediaType: file.mimetype.startsWith('video/') ? 'video' : 'image',
      mimeType: file.mimetype
    })) : [];

    if (!text && files.length === 0) {
      return res.status(400).json({ error: 'Post must have text or files' });
    }

    const post = new Post({
      user: req.user.userId,
      text,
      files,
      tags,
      mentions: [],
      visibility,
      visibilityUsers: visibilityUsers.map((id) => String(id).trim()).filter((id) => /^[a-fA-F0-9]{24}$/.test(id)),
      contentWarning: {
        enabled: isSuspiciousText(text),
        reason: isSuspiciousText(text) ? 'Sensitive language detected' : ''
      }
    });

    if (mentionUsernames.length) {
      const mentionedUsers = await User.find({ username: { $in: mentionUsernames } }).select('_id username');
      post.mentions = mentionedUsers.map((u) => u._id);
    }

    await post.save();
    await post.populate('user', 'username profilePicture verified');

    // broadcast new post via SSE
    sse.sendEvent('new_post', { post: post.toObject() });

    // Update user's postsCount
    await User.findByIdAndUpdate(req.user.userId, { $inc: { postsCount: 1 } });

    if ((post.mentions || []).length) {
      const mentionNotifs = post.mentions
        .filter((uid) => uid.toString() !== req.user.userId)
        .map((uid) => ({
          recipient: uid,
          sender: req.user.userId,
          type: 'mention',
          post: post._id,
          message: 'mentioned you in a post'
        }));
      if (mentionNotifs.length) await Notification.insertMany(mentionNotifs);
    }

    res.status(201).json(post);
  } catch (error) {
    console.error('Post creation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/pin - Pin a post
router.post('/:postId/pin', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.userId;

    // Check if post exists and belongs to user
    const post = await Post.findById(postId);
    if (!post || post.user.toString() !== userId) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Check if already pinned
    const user = await User.findById(userId);
    if (user.pinnedPosts.includes(postId)) {
      return res.status(400).json({ error: 'Post already pinned' });
    }

    // Add to pinned posts
    user.pinnedPosts.push(postId);
    await user.save();

    res.json({ message: 'Post pinned successfully' });
  } catch (error) {
    console.error('Pin post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/unpin - Unpin a post
router.post('/:postId/unpin', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.userId;

    // Remove from pinned posts
    const user = await User.findById(userId);
    user.pinnedPosts = user.pinnedPosts.filter(id => id.toString() !== postId);
    await user.save();

    res.json({ message: 'Post unpinned successfully' });
  } catch (error) {
    console.error('Unpin post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/promote - Promote a post (admin only)
router.post('/:postId/promote', authenticateToken, adminOnly, async (req, res) => {
  try {
    const { postId } = req.params;
    const { reason } = req.body;
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    post.promoted = true;
    post.promotion = { promotedBy: req.user.userId, promotedAt: new Date(), reason: reason || '' };
    await post.save();

    // Broadcast promotion event
    sse.sendEvent('promote', { postId: post._id, promoted: true });
    res.json({ message: 'Post promoted', promoted: true });
  } catch (err) {
    console.error('Promote error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/unpromote - Remove promotion (admin only)
router.post('/:postId/unpromote', authenticateToken, adminOnly, async (req, res) => {
  try {
    const { postId } = req.params;
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    post.promoted = false;
    post.promotion = {};
    await post.save();

    sse.sendEvent('promote', { postId: post._id, promoted: false });
    res.json({ message: 'Post unpromoted', promoted: false });
  } catch (err) {
    console.error('Unpromote error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/like - Like a post
router.post('/:postId/like', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.userId;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const isLiked = post.likes.includes(userId);
    if (isLiked) {
      // Unlike
      post.likes = post.likes.filter(id => id.toString() !== userId);
    } else {
      // Like
      post.likes.push(userId);

      // Create notification for post owner (if not liking own post)
      if (post.user.toString() !== userId) {
        const notification = new Notification({
          recipient: post.user,
          sender: userId,
          type: 'like',
          post: postId,
          message: 'liked your post'
        });
        await notification.save();
      }
    }

    await post.save();
    await Post.findByIdAndUpdate(postId, { $inc: { 'analytics.engagements': 1 } });
    res.json({ likes: post.likes.length, isLiked: !isLiked });
  } catch (error) {
    console.error('Like post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/react - React with emoji (toggle/change reaction)
router.post('/:postId/react', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const { reaction } = req.body;
    const userId = req.user.userId;

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    // Allow single reaction per user: replace if exists, or remove if same reaction clicked
    const existingIndex = post.reactions.findIndex(r => r.user.toString() === userId);
    if (existingIndex > -1) {
      const existing = post.reactions[existingIndex];
      if (existing.emoji === reaction) {
        // remove reaction
        post.reactions.splice(existingIndex, 1);
      } else {
        // update to new emoji
        post.reactions[existingIndex].emoji = reaction;
      }
    } else {
      post.reactions.push({ user: userId, emoji: reaction });
    }

    await post.save();
    // return reactions grouped
    const grouped = post.reactions.reduce((acc, r) => {
      acc[r.emoji] = (acc[r.emoji] || 0) + 1; return acc;
    }, {});
    sse.sendEvent('reaction', { postId, counts: grouped });
    res.json({ reactions: post.reactions, counts: grouped });
  } catch (error) {
    console.error('React error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/comments - Add comment
router.post('/:postId/comments', authenticateToken, validateMutationRequest, applyComposeRateLimit, async (req, res) => {
  try {
    const { postId } = req.params;
    const text = sanitizeText(req.body?.text || '');
    const replyTo = req.body?.replyTo || null;
    const userId = req.user.userId;

    if (!text || !text.trim()) return res.status(400).json({ error: 'Comment text required' });

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const mentionUsernames = extractMentions(text);
    const mentionedUsers = mentionUsernames.length
      ? await User.find({ username: { $in: mentionUsernames } }).select('_id username')
      : [];
    const comment = {
      user: userId,
      text: text.trim(),
      replyTo: (replyTo && /^[a-fA-F0-9]{24}$/.test(String(replyTo))) ? replyTo : null,
      mentions: mentionedUsers.map((u) => u._id)
    };
    post.comments.push(comment);
    await post.save();
    await Post.findByIdAndUpdate(postId, { $inc: { 'analytics.engagements': 1 } });

    // populate last comment user
    const newComment = post.comments[post.comments.length - 1];
    await newComment.populate('user', 'username profilePicture');

    if (post.user.toString() !== userId) {
      await Notification.create({
        recipient: post.user,
        sender: userId,
        type: 'comment',
        post: postId,
        message: 'commented on your post'
      });
    }
    if (comment.replyTo && comment.replyTo.toString() !== userId.toString()) {
      await Notification.create({
        recipient: comment.replyTo,
        sender: userId,
        type: 'reply',
        post: postId,
        message: 'replied to your comment'
      });
    }
    if (mentionedUsers.length) {
      const payload = mentionedUsers
        .filter((u) => u._id.toString() !== userId.toString())
        .map((u) => ({
          recipient: u._id,
          sender: userId,
          type: 'mention',
          post: postId,
          message: 'mentioned you in a comment'
        }));
      if (payload.length) await Notification.insertMany(payload);
    }

    res.status(201).json(newComment);
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/posts/:postId/comments/:commentId - Edit comment
router.put('/:postId/comments/:commentId', authenticateToken, async (req, res) => {
  try {
    const { postId, commentId } = req.params;
    const text = sanitizeText(req.body?.text || '');
    const userId = req.user.userId;

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const comment = post.comments.id(commentId);
    if (!comment) return res.status(404).json({ error: 'Comment not found' });
    if (comment.user.toString() !== userId) return res.status(403).json({ error: 'Not authorized' });

    comment.text = text;
    await post.save();
    res.json(comment);
  } catch (error) {
    console.error('Edit comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/posts/:postId - Edit post text (owner only)
router.put('/:postId', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const text = sanitizeText(req.body?.text || '');
    const userId = req.user.userId;

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.user.toString() !== userId) return res.status(403).json({ error: 'Not authorized' });

    post.text = text;
    await post.save();
    sse.sendEvent('post_edited', { postId, text });
    res.json({ text: post.text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/posts/:postId/files - Replace/add/remove media attachments
router.put('/:postId/files', authenticateToken, upload.array('files', 10), async (req, res) => {
  try {
    const { postId } = req.params;
    let { removeIndexes } = req.body; // expected as JSON array of indexes or JSON string
    if (typeof removeIndexes === 'string') {
      try { removeIndexes = JSON.parse(removeIndexes); } catch (e) { removeIndexes = []; }
    }
    const userId = req.user.userId;

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.user.toString() !== userId) return res.status(403).json({ error: 'Not authorized' });

    // remove specified files by index (descending order to avoid reindexing issues)
    const indexes = Array.isArray(removeIndexes) ? removeIndexes.map(i => parseInt(i)).filter(i => !isNaN(i)).sort((a,b)=>b-a) : [];
    const fs = require('fs');
    const path = require('path');
    for (const idx of indexes) {
      if (post.files[idx]) {
        const fp = post.files[idx].path;
        const full = path.join(__dirname, '..', fp);
        fs.unlink(full, (err) => { if (err) console.warn('unlink error', err); });
        post.files.splice(idx, 1);
      }
    }

    // add new uploaded files
    if (req.files && req.files.length) {
      const newFiles = req.files.map(file => ({ path: file.path.substring(3), mediaType: file.mimetype.startsWith('video/') ? 'video' : 'image', mimeType: file.mimetype }));
      post.files.push(...newFiles);
    }

    await post.save();
    res.json({ files: post.files });
  } catch (err) {
    console.error('Edit files error', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/posts/:postId/comments/:commentId - Delete comment
router.delete('/:postId/comments/:commentId', authenticateToken, async (req, res) => {
  try {
    const { postId, commentId } = req.params;
    const userId = req.user.userId;

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const comment = post.comments.id(commentId);
    if (!comment) return res.status(404).json({ error: 'Comment not found' });
    if (comment.user.toString() !== userId) return res.status(403).json({ error: 'Not authorized' });

    comment.remove();
    await post.save();
    res.json({ message: 'Comment deleted' });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/save - Save a post
router.post('/:postId/save', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.userId;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const isSaved = post.saves.includes(userId);
    if (isSaved) {
      // Unsave
      post.saves = post.saves.filter(id => id.toString() !== userId);
    } else {
      // Save
      post.saves.push(userId);
    }

    await post.save();
    await Post.findByIdAndUpdate(postId, { $inc: { 'analytics.engagements': 1 } });
    sse.sendEvent('save', { postId: post._id, saves: post.saves.length });
    res.json({ saves: post.saves.length, isSaved: !isSaved });
  } catch (error) {
    console.error('Save post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/admin-pin - Pin post globally (admin only)
router.post('/:postId/admin-pin', authenticateToken, adminOnly, async (req, res) => {
  try {
    const { postId } = req.params;
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    post.adminPinned = true;
    post.adminPinnedAt = new Date();
    await post.save();
    sse.sendEvent('admin_pin', { postId, adminPinned: true });
    res.json({ adminPinned: true });
  } catch (error) {
    console.error('Admin pin error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/admin-unpin - Unpin global pin (admin only)
router.post('/:postId/admin-unpin', authenticateToken, adminOnly, async (req, res) => {
  try {
    const { postId } = req.params;
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    post.adminPinned = false;
    post.adminPinnedAt = null;
    await post.save();
    sse.sendEvent('admin_pin', { postId, adminPinned: false });
    res.json({ adminPinned: false });
  } catch (error) {
    console.error('Admin unpin error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/sponsor - mark sponsored slot metadata (admin only)
router.post('/:postId/sponsor', authenticateToken, adminOnly, async (req, res) => {
  try {
    const { postId } = req.params;
    const sponsorName = sanitizeText(req.body?.sponsorName || 'Sponsor').slice(0, 60);
    const campaignId = sanitizeText(req.body?.campaignId || '').slice(0, 60);
    const ctaUrl = String(req.body?.ctaUrl || '').slice(0, 300);
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    post.sponsored = true;
    post.sponsoredMeta = { sponsorName, campaignId, ctaUrl };
    await post.save();
    sse.sendEvent('sponsored', { postId, sponsored: true });
    res.json({ sponsored: true, sponsoredMeta: post.sponsoredMeta });
  } catch (error) {
    console.error('Sponsor post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/unsponsor - remove sponsored slot (admin only)
router.post('/:postId/unsponsor', authenticateToken, adminOnly, async (req, res) => {
  try {
    const { postId } = req.params;
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    post.sponsored = false;
    post.sponsoredMeta = {};
    await post.save();
    sse.sendEvent('sponsored', { postId, sponsored: false });
    res.json({ sponsored: false });
  } catch (error) {
    console.error('Unsponsor post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/impression - analytics impression
router.post('/:postId/impression', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    await Post.findByIdAndUpdate(postId, { $inc: { 'analytics.impressions': 1 } });
    res.json({ ok: true });
  } catch (error) {
    console.error('Impression tracking error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/click - analytics click
router.post('/:postId/click', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    await Post.findByIdAndUpdate(postId, { $inc: { 'analytics.clicks': 1, 'analytics.engagements': 1 } });
    res.json({ ok: true });
  } catch (error) {
    console.error('Click tracking error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/posts/:postId/permalink - share/embed metadata
router.get('/:postId/permalink', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const post = await Post.findById(postId).populate('user', 'username');
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const baseUrl = process.env.APP_BASE_URL || 'http://localhost:5173';
    const permalink = `${baseUrl}/post/${post._id}`;
    const embedHtml = `<iframe src="${permalink}" title="FyHive post by ${post.user?.username || 'user'}" width="420" height="540"></iframe>`;
    res.json({ permalink, embedHtml });
  } catch (error) {
    console.error('Permalink fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/hide - hide post from current user feed
router.post('/:postId/hide', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const user = await User.findById(req.user.userId).select('hiddenPosts');
    if (!user) return res.status(404).json({ error: 'User not found' });
    const exists = (user.hiddenPosts || []).some((id) => id.toString() === postId.toString());
    if (!exists) {
      user.hiddenPosts = [...(user.hiddenPosts || []), postId];
      await user.save();
    }
    res.json({ hidden: true });
  } catch (error) {
    console.error('Hide post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/report - report content (shortcut endpoint)
router.post('/:postId/report', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const reason = sanitizeText(req.body?.reason || 'user_report').slice(0, 120);
    const details = sanitizeText(req.body?.details || '').slice(0, 500);
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const report = await Report.create({
      reporter: req.user.userId,
      post: postId,
      reason,
      details
    });
    res.status(201).json({ reportId: report._id, status: report.status });
  } catch (error) {
    console.error('Report post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/settings/privacy - update feed privacy controls
router.post('/settings/privacy', authenticateToken, async (req, res) => {
  try {
    const mutedKeywords = Array.isArray(req.body?.mutedKeywords)
      ? req.body.mutedKeywords.map((k) => String(k).trim().toLowerCase()).filter(Boolean).slice(0, 100)
      : [];
    const adPersonalizationOptOut = !!req.body?.adPersonalizationOptOut;
    const locale = String(req.body?.locale || 'en-US').slice(0, 24);
    const timezone = String(req.body?.timezone || 'UTC').slice(0, 50);
    const rtlEnabled = !!req.body?.rtlEnabled;

    await User.findByIdAndUpdate(req.user.userId, {
      mutedKeywords,
      adPersonalizationOptOut,
      locale,
      timezone,
      rtlEnabled
    });
    res.json({ message: 'Privacy settings updated' });
  } catch (error) {
    console.error('Privacy settings update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/:postId/block-user - block the post author
router.post('/:postId/block-user', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const post = await Post.findById(postId).select('user');
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const me = await User.findById(req.user.userId).select('blockedUsers');
    if (!me) return res.status(404).json({ error: 'User not found' });
    const target = post.user?.toString();
    if (!target || target === req.user.userId.toString()) {
      return res.status(400).json({ error: 'Invalid block target' });
    }
    if (!(me.blockedUsers || []).some((id) => id.toString() === target)) {
      me.blockedUsers = [...(me.blockedUsers || []), target];
      await me.save();
    }
    res.json({ blocked: true });
  } catch (error) {
    console.error('Block user from post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/posts/notifications/summary - unread badges for feed
router.get('/notifications/summary', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const unread = await Notification.countDocuments({ recipient: userId, read: false });
    const mentionUnread = await Notification.countDocuments({ recipient: userId, type: 'mention', read: false });
    const replyUnread = await Notification.countDocuments({ recipient: userId, type: 'reply', read: false });
    res.json({ unread, mentionUnread, replyUnread });
  } catch (error) {
    console.error('Notification summary error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
