const express = require('express');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const Message = require('../models/Message');
const MessageThread = require('../models/MessageThread');
const Notification = require('../models/Notification');
const Story = require('../models/Story');

const router = express.Router();

const uploadsDir = path.resolve(__dirname, '../../uploads/messages');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
const storiesDir = path.resolve(__dirname, '../../uploads/stories');
if (!fs.existsSync(storiesDir)) {
  fs.mkdirSync(storiesDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const suffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname || '');
    cb(null, `msg-${suffix}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }
});

const storyStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, storiesDir),
  filename: (req, file, cb) => {
    const suffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname || '');
    cb(null, `story-${suffix}${ext}`);
  }
});

const uploadStory = multer({
  storage: storyStorage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed =
      file.mimetype.startsWith('image/') ||
      file.mimetype.startsWith('video/') ||
      file.mimetype.startsWith('audio/') ||
      file.mimetype === 'application/pdf' ||
      file.mimetype.includes('word') ||
      file.mimetype.includes('text');
    if (!allowed) {
      return cb(new Error('Only image/video/audio/document files are allowed'));
    }
    cb(null, true);
  }
});

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access token required' });
  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user;
    next();
  });
};

const toUtcDayKey = (date = new Date()) => date.toISOString().split('T')[0];
const GRACE_HOURS = 24;
const MONTHLY_BUZZ_RESTORE_LIMIT = 5;
const toUtcMonthKey = (date = new Date()) => date.toISOString().slice(0, 7);

const dayDiff = (fromDayKey, toDayKey) => {
  const from = new Date(`${fromDayKey}T00:00:00.000Z`);
  const to = new Date(`${toDayKey}T00:00:00.000Z`);
  return Math.floor((to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000));
};

const looksLikeObjectId = (value) => typeof value === 'string' && /^[a-fA-F0-9]{24}$/.test(value);

const normalizeId = (value) => {
  if (!value) return null;
  const candidates = [value];

  if (value && typeof value === 'object') {
    // Only read own props to avoid Mongoose prototype getters that can recurse.
    if (Object.prototype.hasOwnProperty.call(value, '_id')) candidates.push(value._id);
    if (Object.prototype.hasOwnProperty.call(value, 'id')) candidates.push(value.id);
  }

  for (const candidate of candidates) {
    if (!candidate) continue;
    if (typeof candidate === 'string') {
      if (looksLikeObjectId(candidate)) return candidate;
      continue;
    }
    if (typeof candidate?.toHexString === 'function') {
      const hex = candidate.toHexString();
      if (looksLikeObjectId(hex)) return hex;
    }
  }

  return null;
};

const flattenValues = (input) => (
  Array.isArray(input)
    ? input.flatMap((item) => flattenValues(item))
    : [input]
);

const toIdList = (values = []) => flattenValues(values).map((value) => normalizeId(value)).filter(Boolean);

const buzzLevelForDays = (days = 0) => {
  if (days >= 365) return 'eternal_colony';
  if (days >= 100) return 'queens_circle';
  if (days >= 90) return 'royal_hive';
  if (days >= 30) return 'hive_bonded';
  if (days >= 14) return 'nectar_partners';
  if (days >= 7) return 'honey_friends';
  if (days >= 3) return 'buzz_buddies';
  return 'new';
};

const buzzTitleForDays = (days = 0) => {
  if (days >= 365) return 'Eternal Colony';
  if (days >= 100) return "Queen's Circle";
  if (days >= 90) return 'Royal Hive';
  if (days >= 30) return 'Hive Bonded';
  if (days >= 14) return 'Nectar Partners';
  if (days >= 7) return 'Honey Friends';
  if (days >= 3) return 'Buzz Buddies';
  return 'New Buzz';
};

const buildBuzzMeta = (thread, viewerId) => {
  const viewerIdString = normalizeId(viewerId);
  const participants = toIdList(thread.participants || []);
  const missingToday = toIdList(thread.buzzMissingParticipants || [])
    .filter((id) => id !== viewerIdString);
  return {
    days: thread.buzzDays || 0,
    highestDays: thread.buzzHighestDays || 0,
    level: thread.buzzLevel || 'new',
    levelTitle: buzzTitleForDays(thread.buzzDays || 0),
    shieldCount: thread.buzzShieldCount || 0,
    isGroup: !!thread.isGroup,
    participantCount: participants.length,
    missingParticipants: missingToday
  };
};

const maybeCreateBuzzWarning = async (thread, missingParticipants = []) => {
  const now = new Date();
  const recipients = toIdList(thread.participants || []);
  const sinceQualifiedMs = now.getTime() - new Date(thread.buzzLastQualifiedAt || thread.updatedAt).getTime();
  const hoursSinceQualified = sinceQualifiedMs / (60 * 60 * 1000);

  if (hoursSinceQualified < 24 || hoursSinceQualified >= 48) return;
  if (thread.buzzWarningNotifiedAt && (now.getTime() - new Date(thread.buzzWarningNotifiedAt).getTime()) < 20 * 60 * 60 * 1000) {
    return;
  }

  thread.buzzWarningNotifiedAt = now;
  thread.buzzMissingParticipants = toIdList(missingParticipants);
  await thread.save();

  const warningType = thread.isGroup ? 'hive_warning' : 'buzz_warning';
  const warningText = thread.isGroup
    ? 'Your Hive is losing nectar! Keep chatting before Buzz fades.'
    : 'Your Buzz is about to fade. You have a 24-hour grace window.';

  for (const recipientId of recipients) {
    const senderId = recipients.find((id) => id !== recipientId) || recipientId;
    const existing = await Notification.findOne({
      recipient: recipientId,
      thread: thread._id,
      type: warningType,
      createdAt: { $gte: new Date(now.getTime() - 22 * 60 * 60 * 1000) }
    });
    if (!existing) {
      await Notification.create({
        recipient: recipientId,
        sender: senderId,
        type: warningType,
        thread: thread._id,
        message: warningText
      });
    }
  }
};

const refreshBuzzForThread = async (thread) => {
  const participants = toIdList(thread.participants || []);
  if (participants.length < 2) return thread;

  const now = new Date();
  const todayKey = toUtcDayKey(new Date());
  const lastQualifiedDay = thread.buzzLastQualifiedDay;
  const previousDays = thread.buzzDays || 0;
  let usedShields = 0;

  if (thread.buzzLastQualifiedAt) {
    const hoursSinceLastQualified = (now.getTime() - new Date(thread.buzzLastQualifiedAt).getTime()) / (60 * 60 * 1000);
    if (hoursSinceLastQualified >= 24 + GRACE_HOURS) {
      const missedDays = Math.floor((hoursSinceLastQualified - (24 + GRACE_HOURS)) / 24) + 1;
      const shields = thread.buzzShieldCount || 0;
      if (shields >= missedDays) {
        thread.buzzShieldCount = shields - missedDays;
        usedShields = missedDays;
      } else {
        const consumed = shields;
        thread.buzzDays = 0;
        thread.buzzLastQualifiedDay = null;
        thread.buzzLastQualifiedAt = null;
        thread.buzzShieldCount = 0;
        usedShields = consumed;
      }
    } else if (hoursSinceLastQualified >= 24) {
      await maybeCreateBuzzWarning(thread);
    }
  } else if (lastQualifiedDay) {
    thread.buzzLastQualifiedAt = new Date(`${lastQualifiedDay}T00:00:00.000Z`);
  }

  const dayStart = new Date(`${todayKey}T00:00:00.000Z`);
  const dayEnd = new Date(`${todayKey}T23:59:59.999Z`);
  const dayMessages = await Message.find({
    thread: thread._id,
    createdAt: { $gte: dayStart, $lte: dayEnd }
  }).select('sender reactions.user');

  const senders = new Set();
  const reactors = new Set();
  dayMessages.forEach((msg) => {
    if (msg.sender) senders.add(msg.sender.toString());
    (msg.reactions || []).forEach((r) => {
      if (r.user) reactors.add(r.user.toString());
    });
  });

  const qualifiesToday = participants.every((id) => senders.has(id) && reactors.has(id));
  const missingParticipants = participants.filter((id) => !senders.has(id) || !reactors.has(id));
  thread.buzzMissingParticipants = toIdList(missingParticipants);
  if (qualifiesToday && thread.buzzLastQualifiedDay !== todayKey) {
    thread.buzzDays = (thread.buzzDays || 0) + 1;
    thread.buzzLastQualifiedDay = todayKey;
    thread.buzzLastQualifiedAt = now;
    thread.buzzWarningNotifiedAt = null;
    thread.buzzMissingParticipants = [];
    thread.buzzHighestDays = Math.max(thread.buzzHighestDays || 0, thread.buzzDays || 0);

    if ((thread.buzzDays || 0) % 7 === 0 && (thread.buzzShieldCount || 0) < 3) {
      thread.buzzShieldCount = (thread.buzzShieldCount || 0) + 1;
      thread.buzzShieldHistory = [
        ...(thread.buzzShieldHistory || []),
        { type: 'earned', amount: 1, note: 'Weekly Buzz shield earned' }
      ];
    }
  }

  if (!qualifiesToday && thread.buzzLastQualifiedAt) {
    const hoursSinceLastQualified = (now.getTime() - new Date(thread.buzzLastQualifiedAt).getTime()) / (60 * 60 * 1000);
    if (hoursSinceLastQualified >= 24) {
      await maybeCreateBuzzWarning(thread, missingParticipants);
    }
  }

  if (usedShields > 0) {
    thread.buzzShieldHistory = [
      ...(thread.buzzShieldHistory || []),
      { type: 'used', amount: usedShields, note: 'Auto-used to protect Buzz' }
    ];
  }

  const milestones = [3, 7, 14, 30, 90, 100, 365];
  if ((thread.buzzDays || 0) > previousDays && milestones.includes(thread.buzzDays || 0)) {
    const recipients = participants;
    for (const recipientId of recipients) {
      const senderId = recipients.find((id) => id !== recipientId) || recipientId;
      await Notification.create({
        recipient: recipientId,
        sender: senderId,
        type: 'buzz_milestone',
        thread: thread._id,
        message: `You reached ${thread.buzzDays} days of Buzz - ${buzzTitleForDays(thread.buzzDays)}.`
      });
    }
  }

  thread.buzzLevel = buzzLevelForDays(thread.buzzDays || 0);
  await thread.save();
  return thread;
};

const canUserMessage = async (fromUserId, toUserId) => {
  const currentUser = await User.findById(fromUserId).select('following');
  if (!currentUser) return false;
  return currentUser.following.some((id) => id.toString() === toUserId.toString());
};

const getOrCreatePendingThread = async (fromUserId, toUserId) => {
  const existing = await MessageThread.findOne({
    $or: [
      { initiator: fromUserId, recipient: toUserId },
      { initiator: toUserId, recipient: fromUserId }
    ]
  });
  if (existing) return existing;

  const thread = await MessageThread.create({
    participants: [fromUserId, toUserId],
    initiator: fromUserId,
    recipient: toUserId,
    status: 'pending',
    lastMessageAt: new Date()
  });
  return thread;
};

const getStoryAudienceSet = async (currentUserId) => {
  const me = await User.findById(currentUserId).select('following');
  if (!me) return new Set([currentUserId.toString()]);
  const threads = await MessageThread.find({ participants: currentUserId }).select('participants');
  const threadUserIds = threads.flatMap((thread) =>
    (thread.participants || []).map((id) => id.toString()).filter((id) => id !== currentUserId.toString())
  );
  return new Set([
    currentUserId.toString(),
    ...(me.following || []).map((id) => id.toString()),
    ...threadUserIds
  ]);
};

const canViewStory = (story, viewerId, ownerId, allowedAudienceSet) => {
  if (!story || !viewerId || !ownerId) return false;
  const viewer = viewerId.toString();
  const owner = ownerId.toString();
  if (viewer === owner) return true;
  if (!allowedAudienceSet?.has(owner)) return false;

  const mode = story.privacy?.mode || 'contacts';
  const exceptSet = new Set((story.privacy?.except || []).map((id) => id.toString()));
  const onlySet = new Set((story.privacy?.only || []).map((id) => id.toString()));

  if (mode === 'contacts_except') return !exceptSet.has(viewer);
  if (mode === 'only_share_with') return onlySet.has(viewer);
  return true;
};

const storyMediaUrl = (story) => (
  story?.media?.path ? `/${story.media.path.replace(/\\/g, '/')}` : ''
);

const mapStoryItem = (story, currentUserId) => ({
  id: story._id,
  url: storyMediaUrl(story),
  type: story.storyType || story.media?.mediaType || 'image',
  mediaType: story.media?.mediaType || 'none',
  mimeType: story.media?.mimeType || '',
  caption: story.caption || '',
  textContent: story.textContent || '',
  linkUrl: story.linkUrl || '',
  backgroundColor: story.backgroundColor || '#1f1725',
  likesCount: (story.likes || []).length,
  reactionsCount: (story.reactions || []).length,
  viewCount: (story.viewers || []).length,
  resharesCount: story.resharesCount || 0,
  likedByMe: (story.likes || []).some((id) => id.toString() === currentUserId.toString()),
  myReaction: ((story.reactions || []).find((r) => r.user?.toString() === currentUserId.toString()) || {}).emoji || '',
  createdAt: story.createdAt,
  expiresAt: story.expiresAt
});

// GET /api/messages/following
router.get('/following', authenticateToken, async (req, res) => {
  try {
    const me = await User.findById(req.user.userId).populate('following', 'username profilePicture verified');
    if (!me) return res.status(404).json({ error: 'User not found' });
    res.json((me.following || []).map((u) => ({
      id: u._id,
      username: u.username,
      avatar: u.profilePicture || '/default-avatar.png',
      verified: !!u.verified
    })));
  } catch (error) {
    console.error('Following users fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/messages/stories
router.get('/stories', authenticateToken, async (req, res) => {
  try {
    const currentUserId = req.user.userId;
    const [audienceSet, me] = await Promise.all([
      getStoryAudienceSet(currentUserId),
      User.findById(currentUserId).select('mutedStoryUsers')
    ]);
    const mutedSet = new Set((me?.mutedStoryUsers || []).map((id) => id.toString()));
    const candidateUserIds = Array.from(audienceSet);

    const now = new Date();
    const stories = await Story.find({
      user: { $in: candidateUserIds },
      expiresAt: { $gt: now }
    })
      .sort({ createdAt: -1 })
      .populate('user', 'username profilePicture verified');

    const grouped = new Map();
    for (const story of stories) {
      const key = story.user?._id?.toString();
      if (!key) continue;
      if (key !== currentUserId.toString() && mutedSet.has(key)) continue;
      if (!canViewStory(story, currentUserId, story.user._id, audienceSet)) continue;

      const item = mapStoryItem(story, currentUserId);
      if (!grouped.has(key)) {
        grouped.set(key, {
          user: {
            id: story.user._id,
            username: story.user.username,
            avatar: story.user.profilePicture || '/default-avatar.png',
            verified: !!story.user.verified
          },
          latestStory: item,
          stories: [item],
          totalStories: 1
        });
      } else {
        const prev = grouped.get(key);
        prev.stories.push(item);
        if (new Date(item.createdAt).getTime() > new Date(prev.latestStory.createdAt).getTime()) {
          prev.latestStory = item;
        }
        prev.totalStories += 1;
      }
    }

    const mine = grouped.get(currentUserId.toString()) || null;
    const others = Array.from(grouped.entries())
      .filter(([id]) => id !== currentUserId.toString())
      .map(([, value]) => value);

    res.json({ mine, stories: others });
  } catch (error) {
    console.error('Stories fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages/stories
router.post('/stories', authenticateToken, (req, res, next) => {
  uploadStory.single('file')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'Story file is too large. Max size is 100MB.' });
    }
    return res.status(400).json({ error: err.message || 'Failed to upload story media' });
  });
}, async (req, res) => {
  try {
    const storyType = (req.body.storyType || '').toString().trim().toLowerCase();
    const textContent = (req.body.textContent || '').toString().trim().slice(0, 700);
    const linkUrl = (req.body.linkUrl || '').toString().trim().slice(0, 500);
    const backgroundColor = (req.body.backgroundColor || '#1f1725').toString().trim().slice(0, 24);
    const caption = (req.body.caption || '').toString().trim().slice(0, 160);
    const privacyMode = (req.body.privacyMode || 'contacts').toString();
    const privacyExcept = Array.isArray(req.body.privacyExcept)
      ? req.body.privacyExcept
      : (req.body.privacyExcept ? req.body.privacyExcept.toString().split(',') : []);
    const privacyOnly = Array.isArray(req.body.privacyOnly)
      ? req.body.privacyOnly
      : (req.body.privacyOnly ? req.body.privacyOnly.toString().split(',') : []);
    const durationSec = Math.max(0, parseInt(req.body.durationSec || '0', 10) || 0);

    if (!req.file && !textContent && !linkUrl) {
      return res.status(400).json({ error: 'Story requires a file, text content, or link' });
    }

    let mediaType = 'none';
    let finalStoryType = storyType || 'text';
    if (req.file) {
      if (req.file.mimetype === 'image/gif') {
        mediaType = 'gif';
        finalStoryType = 'gif';
      } else if (req.file.mimetype.startsWith('video/')) {
        mediaType = 'video';
        finalStoryType = 'video';
      } else if (req.file.mimetype.startsWith('audio/')) {
        mediaType = 'voice';
        finalStoryType = 'voice';
      } else if (req.file.mimetype.startsWith('image/')) {
        mediaType = 'image';
        finalStoryType = 'image';
      } else {
        mediaType = 'document';
        finalStoryType = 'document';
      }
    } else if (linkUrl) {
      finalStoryType = 'link';
    } else {
      finalStoryType = 'text';
    }

    if (finalStoryType === 'video' && durationSec > 30) {
      return res.status(400).json({ error: 'Video status must be 30 seconds or less' });
    }

    const normalizedPrivacyMode = ['contacts', 'contacts_except', 'only_share_with'].includes(privacyMode)
      ? privacyMode
      : 'contacts';
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const story = await Story.create({
      user: req.user.userId,
      storyType: finalStoryType,
      media: {
        path: req.file ? `uploads/stories/${path.basename(req.file.path)}`.replace(/\\/g, '/') : '',
        mimeType: req.file?.mimetype || '',
        mediaType,
        originalName: req.file?.originalname || '',
        size: req.file?.size || 0,
        durationSec
      },
      textContent,
      linkUrl,
      backgroundColor,
      caption,
      privacy: {
        mode: normalizedPrivacyMode,
        except: privacyExcept.map((id) => id.toString().trim()).filter((id) => /^[a-fA-F0-9]{24}$/.test(id)),
        only: privacyOnly.map((id) => id.toString().trim()).filter((id) => /^[a-fA-F0-9]{24}$/.test(id))
      },
      expiresAt
    });

    res.status(201).json({
      id: story._id,
      url: storyMediaUrl(story),
      type: story.storyType,
      mediaType: story.media.mediaType,
      caption: story.caption,
      textContent: story.textContent,
      linkUrl: story.linkUrl,
      backgroundColor: story.backgroundColor,
      likesCount: 0,
      reactionsCount: 0,
      viewCount: 0,
      resharesCount: 0,
      likedByMe: false,
      createdAt: story.createdAt,
      expiresAt: story.expiresAt
    });
  } catch (error) {
    console.error('Story upload error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages/stories/:storyId/like
router.post('/stories/:storyId/like', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId.toString();
    const { storyId } = req.params;
    const story = await Story.findById(storyId).populate('user', '_id username');
    if (!story || story.expiresAt <= new Date()) return res.status(404).json({ error: 'Story not found' });

    const audienceSet = await getStoryAudienceSet(userId);
    if (!canViewStory(story, userId, story.user._id, audienceSet)) {
      return res.status(403).json({ error: 'You cannot interact with this story' });
    }

    const alreadyLiked = (story.likes || []).some((id) => id.toString() === userId);
    if (alreadyLiked) {
      story.likes = (story.likes || []).filter((id) => id.toString() !== userId);
    } else {
      story.likes = [...(story.likes || []), userId];
      if (story.user._id.toString() !== userId) {
        await Notification.create({
          recipient: story.user._id,
          sender: userId,
          type: 'story_like',
          message: 'liked your story'
        });
      }
    }
    await story.save();
    res.json({
      liked: !alreadyLiked,
      likesCount: (story.likes || []).length
    });
  } catch (error) {
    console.error('Story like error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages/stories/:storyId/reshare
router.post('/stories/:storyId/reshare', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId.toString();
    const { storyId } = req.params;
    const story = await Story.findById(storyId).populate('user', '_id username');
    if (!story || story.expiresAt <= new Date()) return res.status(404).json({ error: 'Story not found' });

    const audienceSet = await getStoryAudienceSet(userId);
    if (!canViewStory(story, userId, story.user._id, audienceSet)) {
      return res.status(403).json({ error: 'You cannot reshare this story' });
    }

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const reshared = await Story.create({
      user: userId,
      storyType: story.storyType || 'image',
      media: {
        path: story.media.path,
        mimeType: story.media.mimeType,
        mediaType: story.media.mediaType,
        originalName: story.media.originalName,
        size: story.media.size,
        durationSec: story.media.durationSec || 0
      },
      textContent: story.textContent || '',
      linkUrl: story.linkUrl || '',
      backgroundColor: story.backgroundColor || '#1f1725',
      caption: story.caption ? `Reshared: ${story.caption}` : `Reshared from @${story.user.username}`,
      originalStory: story._id,
      expiresAt
    });

    story.resharesCount = (story.resharesCount || 0) + 1;
    await story.save();

    if (story.user._id.toString() !== userId) {
      await Notification.create({
        recipient: story.user._id,
        sender: userId,
        type: 'story_reshare',
        message: 'reshared your story'
      });
    }

    res.status(201).json({
      id: reshared._id,
      url: storyMediaUrl(reshared),
      type: reshared.storyType,
      mediaType: reshared.media.mediaType,
      caption: reshared.caption,
      textContent: reshared.textContent,
      linkUrl: reshared.linkUrl,
      backgroundColor: reshared.backgroundColor,
      createdAt: reshared.createdAt,
      expiresAt: reshared.expiresAt
    });
  } catch (error) {
    console.error('Story reshare error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages/stories/:storyId/view
router.post('/stories/:storyId/view', authenticateToken, async (req, res) => {
  try {
    const viewerId = req.user.userId.toString();
    const { storyId } = req.params;
    const story = await Story.findById(storyId).populate('user', '_id');
    if (!story || story.expiresAt <= new Date()) return res.status(404).json({ error: 'Story not found' });

    const audienceSet = await getStoryAudienceSet(viewerId);
    if (!canViewStory(story, viewerId, story.user._id, audienceSet)) {
      return res.status(403).json({ error: 'You cannot view this story' });
    }

    const alreadyViewed = (story.viewers || []).some((v) => v.viewerId?.toString() === viewerId);
    if (!alreadyViewed && story.user._id.toString() !== viewerId) {
      story.viewers = [...(story.viewers || []), { viewerId, viewedAt: new Date() }];
      await story.save();
    }
    res.json({ viewed: true, viewCount: (story.viewers || []).length });
  } catch (error) {
    console.error('Story view error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/messages/stories/:storyId/viewers
router.get('/stories/:storyId/viewers', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId.toString();
    const { storyId } = req.params;
    const story = await Story.findById(storyId).populate('viewers.viewerId', 'username profilePicture verified');
    if (!story || story.expiresAt <= new Date()) return res.status(404).json({ error: 'Story not found' });
    if (story.user.toString() !== userId) return res.status(403).json({ error: 'Only story owner can view viewers list' });

    const viewers = (story.viewers || [])
      .sort((a, b) => new Date(a.viewedAt).getTime() - new Date(b.viewedAt).getTime())
      .map((v) => ({
        id: v.viewerId?._id || v.viewerId,
        username: v.viewerId?.username || 'unknown',
        avatar: v.viewerId?.profilePicture || '/default-avatar.png',
        verified: !!v.viewerId?.verified,
        viewedAt: v.viewedAt
      }));
    res.json({ viewCount: viewers.length, viewers });
  } catch (error) {
    console.error('Story viewers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages/stories/:storyId/react
router.post('/stories/:storyId/react', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId.toString();
    const { storyId } = req.params;
    const emoji = (req.body?.emoji || '😍').toString().slice(0, 8);
    const story = await Story.findById(storyId).populate('user', '_id');
    if (!story || story.expiresAt <= new Date()) return res.status(404).json({ error: 'Story not found' });

    const audienceSet = await getStoryAudienceSet(userId);
    if (!canViewStory(story, userId, story.user._id, audienceSet)) {
      return res.status(403).json({ error: 'You cannot react to this story' });
    }

    const existingIndex = (story.reactions || []).findIndex((r) => r.user?.toString() === userId);
    if (existingIndex >= 0) {
      story.reactions.splice(existingIndex, 1);
    } else {
      story.reactions.push({ user: userId, emoji });
    }
    await story.save();
    res.json({
      reacted: existingIndex < 0,
      reactionsCount: (story.reactions || []).length,
      myReaction: ((story.reactions || []).find((r) => r.user?.toString() === userId) || {}).emoji || ''
    });
  } catch (error) {
    console.error('Story react error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages/stories/:storyId/reply
router.post('/stories/:storyId/reply', authenticateToken, async (req, res) => {
  try {
    const fromUserId = req.user.userId.toString();
    const { storyId } = req.params;
    const text = (req.body?.text || '').toString().trim().slice(0, 500);
    if (!text) return res.status(400).json({ error: 'Reply text is required' });

    const story = await Story.findById(storyId).populate('user', '_id username');
    if (!story || story.expiresAt <= new Date()) return res.status(404).json({ error: 'Story not found' });
    const toUserId = story.user._id.toString();
    if (toUserId === fromUserId) return res.status(400).json({ error: 'Cannot reply to your own story' });

    const audienceSet = await getStoryAudienceSet(fromUserId);
    if (!canViewStory(story, fromUserId, story.user._id, audienceSet)) {
      return res.status(403).json({ error: 'You cannot reply to this story' });
    }

    const thread = await getOrCreatePendingThread(fromUserId, toUserId);
    const message = await Message.create({
      thread: thread._id,
      sender: fromUserId,
      text: `Reply to your status: ${text}`,
      readBy: [fromUserId]
    });

    thread.lastMessage = message.text;
    thread.lastMessageAt = new Date();
    thread.lastMessageSender = fromUserId;
    await thread.save();

    res.status(201).json({ messageId: message._id, threadId: thread._id, status: thread.status });
  } catch (error) {
    console.error('Story reply error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages/stories/mute/:userId
router.post('/stories/mute/:userId', authenticateToken, async (req, res) => {
  try {
    const currentUserId = req.user.userId.toString();
    const targetId = req.params.userId.toString();
    if (targetId === currentUserId) return res.status(400).json({ error: 'Cannot mute yourself' });

    const me = await User.findById(currentUserId).select('mutedStoryUsers');
    if (!me) return res.status(404).json({ error: 'User not found' });
    const muted = (me.mutedStoryUsers || []).map((id) => id.toString());
    const isMuted = muted.includes(targetId);
    if (isMuted) {
      me.mutedStoryUsers = (me.mutedStoryUsers || []).filter((id) => id.toString() !== targetId);
    } else {
      me.mutedStoryUsers = [...(me.mutedStoryUsers || []), targetId];
    }
    await me.save();
    res.json({ muted: !isMuted });
  } catch (error) {
    console.error('Story mute toggle error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/messages/buzz/leaderboard
router.get('/buzz/leaderboard', authenticateToken, async (req, res) => {
  try {
    const limit = Math.min(25, Math.max(3, parseInt(req.query.limit || '10', 10)));
    const threads = await MessageThread.find({
      status: 'accepted',
      buzzDays: { $gt: 0 }
    })
      .sort({ buzzDays: -1, buzzHighestDays: -1, updatedAt: -1 })
      .limit(limit)
      .populate('participants', 'username profilePicture verified');

    const rows = threads.map((thread, index) => ({
      rank: index + 1,
      threadId: thread._id,
      isGroup: !!thread.isGroup,
      groupName: thread.groupName || '',
      participants: (thread.participants || []).map((p) => ({
        id: p._id,
        username: p.username,
        avatar: p.profilePicture || '/default-avatar.png',
        verified: !!p.verified
      })),
      days: thread.buzzDays || 0,
      title: buzzTitleForDays(thread.buzzDays || 0)
    }));

    res.json(rows);
  } catch (error) {
    console.error('Buzz leaderboard error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/messages/buzz/skins
router.get('/buzz/skins', authenticateToken, async (req, res) => {
  const month = new Date().getUTCMonth() + 1;
  const seasonalByMonth = {
    1: 'Winter Bee',
    2: 'Royal Rose Bee',
    3: 'Spring Bloom Bee',
    4: 'Honey Rain Bee',
    5: 'Sunrise Bee',
    6: 'Neon Bee',
    7: 'Firefly Bee',
    8: 'Golden Dust Bee',
    9: 'Harvest Bee',
    10: 'Halloween Bee',
    11: 'Amber Mist Bee',
    12: 'Snow Hive Bee'
  };
  res.json({
    activeSeasonalSkin: seasonalByMonth[month] || 'Golden Bee',
    skins: ['Classic Bee', 'Golden Bee', 'Royal Bee', 'Neon Bee', 'Halloween Bee', 'Winter Bee']
  });
});

// POST /api/messages/hives
router.post('/hives', authenticateToken, async (req, res) => {
  try {
    const creatorId = req.user.userId.toString();
    const name = (req.body?.name || '').toString().trim().slice(0, 60);
    const participantIds = Array.isArray(req.body?.participantIds) ? req.body.participantIds.map((id) => id.toString()) : [];
    const uniqueIds = Array.from(new Set([creatorId, ...participantIds])).slice(0, 5);

    if (uniqueIds.length < 3 || uniqueIds.length > 5) {
      return res.status(400).json({ error: 'Hive circles must have 3 to 5 members' });
    }

    const users = await User.find({ _id: { $in: uniqueIds } }).select('_id');
    if (users.length !== uniqueIds.length) {
      return res.status(400).json({ error: 'One or more users are invalid' });
    }

    const thread = await MessageThread.create({
      participants: uniqueIds,
      initiator: creatorId,
      recipient: creatorId,
      isGroup: true,
      groupName: name || 'Hive Circle',
      status: 'accepted',
      lastMessageAt: new Date(),
      buzzLastQualifiedAt: new Date()
    });

    res.status(201).json({
      id: thread._id,
      groupName: thread.groupName,
      participantCount: uniqueIds.length
    });
  } catch (error) {
    console.error('Create hive circle error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/messages/conversations
router.get('/conversations', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const threads = await MessageThread.find({ participants: userId })
      .populate('participants', 'username profilePicture verified')
      .sort({ lastMessageAt: -1 });

    await Promise.all(threads.map((thread) => refreshBuzzForThread(thread)));

    const unreadByThreadId = new Map();
    await Promise.all(threads.map(async (thread) => {
      const unreadCount = await Message.countDocuments({
        thread: thread._id,
        sender: { $ne: userId },
        readBy: { $ne: userId },
        deletedForUsers: { $ne: userId },
        deletedForEveryone: { $ne: true }
      });
      unreadByThreadId.set(thread._id.toString(), unreadCount);
    }));

    const mapped = threads
      .filter((t) => t.status === 'accepted' || t.initiator.toString() === userId.toString())
      .map((thread) => {
        const other = (thread.participants || []).find((p) => p._id.toString() !== userId.toString());
        return {
          id: thread._id,
          pinned: (thread.pinnedBy || []).some((id) => id.toString() === userId.toString()),
          status: thread.status,
          isGroup: !!thread.isGroup,
          groupName: thread.groupName || '',
          buzz: buildBuzzMeta(thread, userId),
          user: thread.isGroup
            ? {
              id: thread._id,
              username: thread.groupName || 'Hive Circle',
              avatar: thread.groupAvatar || '/default-avatar.png',
              verified: false,
              isOnline: false
            }
            : (other ? {
              id: other._id,
              username: other.username,
              avatar: other.profilePicture || '/default-avatar.png',
              verified: !!other.verified,
              isOnline: false
          } : null),
          lastMessage: thread.lastMessage || '',
          timestamp: thread.lastMessageAt || thread.updatedAt,
          unreadCount: unreadByThreadId.get(thread._id.toString()) || 0
        };
      })
      .filter((c) => !!c.user);

    res.json(mapped);
  } catch (error) {
    console.error('Conversations fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages/conversations/:threadId/read
router.post('/conversations/:threadId/read', authenticateToken, async (req, res) => {
  try {
    const { threadId } = req.params;
    const userId = req.user.userId;
    const thread = await MessageThread.findById(threadId);
    if (!thread) return res.status(404).json({ error: 'Conversation not found' });
    if (!toIdList(thread.participants || []).includes(userId.toString())) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const result = await Message.updateMany(
      {
        thread: threadId,
        sender: { $ne: userId },
        readBy: { $ne: userId }
      },
      { $addToSet: { readBy: userId } }
    );

    res.json({ ok: true, marked: result.modifiedCount || 0 });
  } catch (error) {
    console.error('Mark read error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/messages/conversations/:threadId/messages
router.get('/conversations/:threadId/messages', authenticateToken, async (req, res) => {
  try {
    const { threadId } = req.params;
    const userId = req.user.userId;
    const thread = await MessageThread.findById(threadId).populate('participants', 'username profilePicture verified');
    if (!thread) return res.status(404).json({ error: 'Conversation not found' });
    const isParticipant = toIdList(thread.participants || []).includes(userId.toString());
    if (!isParticipant) return res.status(403).json({ error: 'Forbidden' });
    if (thread.status === 'declined') return res.status(403).json({ error: 'Conversation declined' });
    if (thread.status === 'pending' && thread.initiator.toString() !== userId.toString()) {
      return res.status(403).json({ error: 'Message request pending approval' });
    }

    await refreshBuzzForThread(thread);

    await Message.updateMany(
      {
        thread: threadId,
        sender: { $ne: userId },
        readBy: { $ne: userId }
      },
      { $addToSet: { readBy: userId } }
    );

    const messages = await Message.find({
      thread: threadId,
      deletedForUsers: { $ne: userId }
    })
      .sort({ createdAt: 1 })
      .populate('sender', 'username profilePicture verified');

    const mapped = messages.map((m) => ({
      id: m._id,
      senderId: m.sender?._id || m.sender,
      sender: m.sender ? {
        id: m.sender._id,
        username: m.sender.username,
        avatar: m.sender.profilePicture || '/default-avatar.png',
        verified: !!m.sender.verified
      } : null,
      text: m.deletedForEveryone ? 'This user has deleted the message' : (m.text || ''),
      isDeleted: !!m.deletedForEveryone,
      deletedAt: m.deletedAt || null,
      attachments: m.deletedForEveryone ? [] : (m.attachments || []).map((a, idx) => ({
        id: `${m._id}-${idx}`,
        name: a.originalName || 'file',
        type: a.mediaType || 'file',
        mimeType: a.mimeType || '',
        url: `/${a.path.replace(/\\/g, '/')}`
      })),
      reactions: m.deletedForEveryone ? [] : (m.reactions || []).map((r) => ({
        userId: r.user?.toString(),
        emoji: r.emoji || '🐝'
      })),
      timestamp: m.createdAt,
      isRead: (m.readBy || []).some((id) => id.toString() === userId.toString())
    }));

    res.json({
      threadStatus: thread.status,
      isGroup: !!thread.isGroup,
      groupName: thread.groupName || '',
      participants: (thread.participants || []).map((p) => ({
        id: p._id,
        username: p.username,
        avatar: p.profilePicture || '/default-avatar.png',
        verified: !!p.verified
      })),
      buzz: buildBuzzMeta(thread, userId),
      messages: mapped
    });
  } catch (error) {
    console.error('Messages fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages/conversations/:threadId/pin
router.post('/conversations/:threadId/pin', authenticateToken, async (req, res) => {
  try {
    const { threadId } = req.params;
    const userId = req.user.userId;
    const thread = await MessageThread.findById(threadId);
    if (!thread) return res.status(404).json({ error: 'Conversation not found' });
    if (!toIdList(thread.participants || []).includes(userId.toString())) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const isPinned = (thread.pinnedBy || []).some((id) => id.toString() === userId.toString());
    if (isPinned) {
      thread.pinnedBy = (thread.pinnedBy || []).filter((id) => id.toString() !== userId.toString());
    } else {
      thread.pinnedBy = [...(thread.pinnedBy || []), userId];
    }
    await thread.save();
    res.json({ pinned: !isPinned });
  } catch (error) {
    console.error('Pin conversation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/messages/hives
router.get('/hives', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const hives = await MessageThread.find({
      participants: userId,
      isGroup: true,
      status: 'accepted'
    })
      .populate('participants', 'username profilePicture verified')
      .sort({ lastMessageAt: -1 });

    const payload = hives.map((thread) => ({
      id: thread._id,
      name: thread.groupName || 'Hive Circle',
      memberCount: (thread.participants || []).length,
      members: (thread.participants || []).map((p) => ({
        id: p._id,
        username: p.username,
        avatar: p.profilePicture || '/default-avatar.png'
      })),
      buzz: buildBuzzMeta(thread, userId)
    }));

    res.json(payload);
  } catch (error) {
    console.error('Hive circles fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/messages/conversations/:threadId/buzz/milestones
router.get('/conversations/:threadId/buzz/milestones', authenticateToken, async (req, res) => {
  try {
    const { threadId } = req.params;
    const userId = req.user.userId;
    const thread = await MessageThread.findById(threadId).populate('participants', 'username');
    if (!thread) return res.status(404).json({ error: 'Conversation not found' });
    if (!(thread.participants || []).some((p) => p._id.toString() === userId.toString())) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const milestones = [3, 7, 14, 30, 90, 100, 365].map((days) => ({
      days,
      title: buzzTitleForDays(days),
      reached: (thread.buzzHighestDays || 0) >= days
    }));

    res.json({
      currentDays: thread.buzzDays || 0,
      highestDays: thread.buzzHighestDays || 0,
      milestones
    });
  } catch (error) {
    console.error('Buzz milestones error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/messages/conversations/:threadId/buzz/shields/history
router.get('/conversations/:threadId/buzz/shields/history', authenticateToken, async (req, res) => {
  try {
    const { threadId } = req.params;
    const userId = req.user.userId;
    const thread = await MessageThread.findById(threadId);
    if (!thread) return res.status(404).json({ error: 'Conversation not found' });
    if (!toIdList(thread.participants || []).includes(userId.toString())) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.json({
      shieldCount: thread.buzzShieldCount || 0,
      history: (thread.buzzShieldHistory || []).slice(-20).reverse()
    });
  } catch (error) {
    console.error('Shield history error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages/conversations/:threadId/buzz/shields/purchase
router.post('/conversations/:threadId/buzz/shields/purchase', authenticateToken, async (req, res) => {
  try {
    const { threadId } = req.params;
    const userId = req.user.userId;
    const amount = Math.min(3, Math.max(1, parseInt(req.body?.amount || '1', 10)));
    const thread = await MessageThread.findById(threadId);
    if (!thread) return res.status(404).json({ error: 'Conversation not found' });
    if (!toIdList(thread.participants || []).includes(userId.toString())) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const next = Math.min(3, (thread.buzzShieldCount || 0) + amount);
    const added = next - (thread.buzzShieldCount || 0);
    thread.buzzShieldCount = next;
    if (added > 0) {
      thread.buzzShieldHistory = [
        ...(thread.buzzShieldHistory || []),
        { type: 'purchased', amount: added, actor: userId, note: 'Purchased Honey Shield' }
      ];
    }
    await thread.save();
    res.json({ shieldCount: thread.buzzShieldCount, added });
  } catch (error) {
    console.error('Shield purchase error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages/conversations/:threadId/buzz/shields/use
router.post('/conversations/:threadId/buzz/shields/use', authenticateToken, async (req, res) => {
  try {
    const { threadId } = req.params;
    const userId = req.user.userId;
    const user = await User.findById(userId).select('buzzRestoreMonth buzzRestoreCount');
    if (!user) return res.status(404).json({ error: 'User not found' });

    const currentMonth = toUtcMonthKey();
    if (user.buzzRestoreMonth !== currentMonth) {
      user.buzzRestoreMonth = currentMonth;
      user.buzzRestoreCount = 0;
    }
    if ((user.buzzRestoreCount || 0) >= MONTHLY_BUZZ_RESTORE_LIMIT) {
      return res.status(429).json({
        error: 'Monthly Buzz restore limit reached. Please wait until next month.'
      });
    }

    const thread = await MessageThread.findById(threadId);
    if (!thread) return res.status(404).json({ error: 'Conversation not found' });
    if (!toIdList(thread.participants || []).includes(userId.toString())) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if ((thread.buzzShieldCount || 0) < 1) {
      return res.status(400).json({ error: 'No Honey Shields available' });
    }

    thread.buzzShieldCount -= 1;
    thread.buzzLastQualifiedAt = new Date();
    thread.buzzWarningNotifiedAt = null;
    thread.buzzShieldHistory = [
      ...(thread.buzzShieldHistory || []),
      { type: 'used', amount: 1, actor: userId, note: 'Manual Honey Shield activation' }
    ];
    await thread.save();
    user.buzzRestoreCount = (user.buzzRestoreCount || 0) + 1;
    user.buzzRestoreMonth = currentMonth;
    await user.save();

    res.json({
      shieldCount: thread.buzzShieldCount,
      restoresLeftThisMonth: Math.max(0, MONTHLY_BUZZ_RESTORE_LIMIT - (user.buzzRestoreCount || 0)),
      buzz: buildBuzzMeta(thread, userId)
    });
  } catch (error) {
    console.error('Shield use error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages/start/:userId (creates pending request + first message)
router.post('/start/:userId', authenticateToken, upload.array('files', 5), async (req, res) => {
  try {
    const fromUserId = req.user.userId;
    const toUserId = req.params.userId;
    const text = (req.body.text || '').trim();
    const files = req.files || [];
    if (!text && files.length === 0) return res.status(400).json({ error: 'Message text or attachment required' });
    if (fromUserId.toString() === toUserId.toString()) return res.status(400).json({ error: 'Cannot message yourself' });

    const target = await User.findById(toUserId).select('_id');
    if (!target) return res.status(404).json({ error: 'User not found' });

    const allowed = await canUserMessage(fromUserId, toUserId);
    if (!allowed) return res.status(403).json({ error: 'You can only message users you follow' });

    const thread = await getOrCreatePendingThread(fromUserId, toUserId);
    if (thread.status === 'declined') {
      return res.status(403).json({ error: 'Message request was declined' });
    }
    if (thread.initiator.toString() !== fromUserId.toString() && thread.status === 'pending') {
      return res.status(403).json({ error: 'This request is pending your approval decision' });
    }

    const attachments = files.map((file) => ({
      path: `uploads/messages/${path.basename(file.path)}`.replace(/\\/g, '/'),
      mimeType: file.mimetype,
      mediaType: file.mimetype.startsWith('image/') ? 'image' : 'file',
      originalName: file.originalname,
      size: file.size
    }));

    const message = await Message.create({
      thread: thread._id,
      sender: fromUserId,
      text,
      attachments,
      readBy: [fromUserId]
    });

    thread.lastMessage = text || `Attachment (${attachments.length})`;
    thread.lastMessageAt = new Date();
    thread.lastMessageSender = fromUserId;
    await thread.save();
    await refreshBuzzForThread(thread);

    if (thread.status === 'pending') {
      const existingPending = await Notification.findOne({
        recipient: toUserId,
        sender: fromUserId,
        thread: thread._id,
        type: 'message_request',
        actionStatus: 'pending'
      });
      if (!existingPending) {
        await Notification.create({
          recipient: toUserId,
          sender: fromUserId,
          type: 'message_request',
          thread: thread._id,
          actionStatus: 'pending',
          message: 'wants to send you a message. Accept or decline?'
        });
      }
    }

    res.status(201).json({
      threadId: thread._id,
      status: thread.status,
      buzz: buildBuzzMeta(thread, fromUserId),
      message: {
        id: message._id,
        text: message.text,
        timestamp: message.createdAt
      }
    });
  } catch (error) {
    console.error('Start conversation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages/conversations/:threadId/messages
router.post('/conversations/:threadId/messages', authenticateToken, upload.array('files', 5), async (req, res) => {
  try {
    const { threadId } = req.params;
    const userId = req.user.userId;
    const text = (req.body.text || '').trim();
    const files = req.files || [];
    if (!text && files.length === 0) return res.status(400).json({ error: 'Message text or attachment required' });

    const thread = await MessageThread.findById(threadId);
    if (!thread) return res.status(404).json({ error: 'Conversation not found' });
    const isParticipant = toIdList(thread.participants || []).includes(userId.toString());
    if (!isParticipant) return res.status(403).json({ error: 'Forbidden' });
    if (thread.status === 'declined') return res.status(403).json({ error: 'Conversation declined' });
    if (thread.status === 'pending' && thread.initiator.toString() !== userId.toString()) {
      return res.status(403).json({ error: 'Message request pending approval' });
    }

    const attachments = files.map((file) => ({
      path: `uploads/messages/${path.basename(file.path)}`.replace(/\\/g, '/'),
      mimeType: file.mimetype,
      mediaType: file.mimetype.startsWith('image/') ? 'image' : 'file',
      originalName: file.originalname,
      size: file.size
    }));

    const message = await Message.create({
      thread: thread._id,
      sender: userId,
      text,
      attachments,
      readBy: [userId]
    });

    thread.lastMessage = text || `Attachment (${attachments.length})`;
    thread.lastMessageAt = new Date();
    thread.lastMessageSender = userId;
    await thread.save();
    await refreshBuzzForThread(thread);

    res.status(201).json({
      id: message._id,
      senderId: userId,
      text: message.text,
      attachments: (message.attachments || []).map((a, idx) => ({
        id: `${message._id}-${idx}`,
        name: a.originalName || 'file',
        type: a.mediaType || 'file',
        mimeType: a.mimeType || '',
        url: `/${a.path.replace(/\\/g, '/')}`
      })),
      reactions: [],
      buzz: buildBuzzMeta(thread, userId),
      timestamp: message.createdAt,
      isRead: false
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages/conversations/:threadId/messages/:messageId/react
router.post('/conversations/:threadId/messages/:messageId/react', authenticateToken, async (req, res) => {
  try {
    const { threadId, messageId } = req.params;
    const userId = req.user.userId;
    const emoji = (req.body?.emoji || '🐝').toString().slice(0, 8);

    const thread = await MessageThread.findById(threadId);
    if (!thread) return res.status(404).json({ error: 'Conversation not found' });

    const isParticipant = toIdList(thread.participants || []).includes(userId.toString());
    if (!isParticipant) return res.status(403).json({ error: 'Forbidden' });

    const message = await Message.findOne({ _id: messageId, thread: threadId });
    if (!message) return res.status(404).json({ error: 'Message not found' });
    if (message.deletedForEveryone) return res.status(400).json({ error: 'Cannot react to a deleted message' });

    const existingReactionIndex = (message.reactions || []).findIndex(
      (reaction) => reaction.user?.toString() === userId.toString()
    );

    let reacted = false;
    if (existingReactionIndex >= 0) {
      message.reactions.splice(existingReactionIndex, 1);
    } else {
      message.reactions.push({ user: userId, emoji });
      reacted = true;
    }

    await message.save();
    await refreshBuzzForThread(thread);

    res.json({
      reacted,
      reactions: (message.reactions || []).map((r) => ({
        userId: r.user?.toString(),
        emoji: r.emoji || '🐝'
      })),
      buzz: buildBuzzMeta(thread, userId)
    });
  } catch (error) {
    console.error('Message reaction error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/messages/conversations/:threadId/messages/:messageId
router.delete('/conversations/:threadId/messages/:messageId', authenticateToken, async (req, res) => {
  try {
    const { threadId, messageId } = req.params;
    const userId = req.user.userId;
    const scope = ((req.query?.scope || req.body?.scope || 'everyone')).toString().toLowerCase();

    const thread = await MessageThread.findById(threadId);
    if (!thread) return res.status(404).json({ error: 'Conversation not found' });
    if (!toIdList(thread.participants || []).includes(userId.toString())) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const message = await Message.findOne({ _id: messageId, thread: threadId });
    if (!message) return res.status(404).json({ error: 'Message not found' });
    if (scope === 'me') {
      const deletedForUsers = Array.isArray(message.deletedForUsers) ? message.deletedForUsers : [];
      const alreadyDeletedForMe = deletedForUsers.some((id) => id.toString() === userId.toString());
      if (!alreadyDeletedForMe) {
        message.deletedForUsers = [...deletedForUsers, userId];
        await message.save();
      }
      return res.json({
        id: message._id,
        scope: 'me',
        removedForMe: true
      });
    }

    if (message.sender.toString() !== userId.toString()) {
      return res.status(403).json({ error: 'You can only delete your own messages for everyone' });
    }

    if (!message.deletedForEveryone) {
      message.text = '';
      message.attachments = [];
      message.reactions = [];
      message.deletedForEveryone = true;
      message.deletedBy = userId;
      message.deletedAt = new Date();
      await message.save();
    }

    const latest = await Message.findOne({ thread: threadId }).sort({ createdAt: -1 });
    if (latest && latest._id.toString() === message._id.toString()) {
      thread.lastMessage = 'This user has deleted the message';
      await thread.save();
    }

    res.json({
      id: message._id,
      scope: 'everyone',
      text: 'This user has deleted the message',
      isDeleted: true,
      deletedAt: message.deletedAt || new Date(),
      attachments: [],
      reactions: [],
      threadLastMessage: thread.lastMessage || 'This user has deleted the message'
    });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages/requests/:notificationId/accept
router.post('/requests/:notificationId/accept', authenticateToken, async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user.userId;
    const notification = await Notification.findOne({
      _id: notificationId,
      recipient: userId,
      type: 'message_request',
      actionStatus: 'pending'
    });
    if (!notification) return res.status(404).json({ error: 'Message request not found' });

    const thread = await MessageThread.findById(notification.thread);
    if (!thread) return res.status(404).json({ error: 'Conversation not found' });
    thread.status = 'accepted';
    await thread.save();

    notification.actionStatus = 'accepted';
    notification.read = true;
    await notification.save();

    await Notification.create({
      recipient: notification.sender,
      sender: userId,
      type: 'message_request_accepted',
      thread: thread._id,
      actionStatus: 'accepted',
      message: 'accepted your message request'
    });

    res.json({ message: 'Message request accepted', threadId: thread._id });
  } catch (error) {
    console.error('Accept message request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages/requests/:notificationId/decline
router.post('/requests/:notificationId/decline', authenticateToken, async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user.userId;
    const notification = await Notification.findOne({
      _id: notificationId,
      recipient: userId,
      type: 'message_request',
      actionStatus: 'pending'
    });
    if (!notification) return res.status(404).json({ error: 'Message request not found' });

    const thread = await MessageThread.findById(notification.thread);
    if (!thread) return res.status(404).json({ error: 'Conversation not found' });
    thread.status = 'declined';
    await thread.save();

    notification.actionStatus = 'declined';
    notification.read = true;
    await notification.save();

    await Notification.create({
      recipient: notification.sender,
      sender: userId,
      type: 'message_request_declined',
      thread: thread._id,
      actionStatus: 'declined',
      message: 'declined your message request'
    });

    res.json({ message: 'Message request declined' });
  } catch (error) {
    console.error('Decline message request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
