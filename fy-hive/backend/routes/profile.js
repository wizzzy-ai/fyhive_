const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const Notification = require('../models/Notification');
const Post = require('../models/Post');

const router = express.Router();

const avatarUploadDir = path.resolve(__dirname, '../../uploads/avatars');
if (!fs.existsSync(avatarUploadDir)) {
  fs.mkdirSync(avatarUploadDir, { recursive: true });
}

const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, avatarUploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `avatar-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed'));
    }
    cb(null, true);
  }
});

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

// GET /api/profile
router.get('/', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password').populate('recentVisitors.viewerId', 'username profilePicture').populate('pinnedPosts');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      id: user._id,
      username: user.username,
      email: user.email,
      verified: user.verified,
      bio: user.bio,
      profilePicture: user.profilePicture,
      followers: user.followers,
      following: user.following,
      postsCount: user.postsCount,
      createdAt: user.createdAt,
      isProfilePublic: user.isProfilePublic,
      isPostsPublic: user.isPostsPublic,
      requireFollowerApproval: user.requireFollowerApproval,
      theme: user.theme,
      contentPreferences: user.contentPreferences,
      recentVisitors: user.recentVisitors,
      pinnedPosts: user.pinnedPosts
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/profile
router.put('/', authenticateToken, async (req, res) => {
  try {
    const {
      bio,
      profilePicture,
      isProfilePublic,
      isPostsPublic,
      requireFollowerApproval,
      notifications,
      twoFactorEnabled,
      theme,
      contentPreferences
    } = req.body;

    const updateData = {};
    const allowedLangs = new Set(['en', 'es', 'fr', 'de', 'zh', 'ja', 'ar', 'pt']);
    if (bio !== undefined) updateData.bio = bio;
    if (profilePicture !== undefined) updateData.profilePicture = profilePicture;
    if (isProfilePublic !== undefined) updateData.isProfilePublic = isProfilePublic;
    if (isPostsPublic !== undefined) updateData.isPostsPublic = isPostsPublic;
    if (requireFollowerApproval !== undefined) updateData.requireFollowerApproval = requireFollowerApproval;
    if (notifications !== undefined) updateData.notifications = notifications;
    if (theme !== undefined && ['light', 'dark', 'auto'].includes(String(theme))) {
      updateData.theme = theme;
    }
    if (contentPreferences && typeof contentPreferences === 'object') {
      const nextContentPreferences = {
        ageRestriction: ['all', '13+', '16+', '18+'].includes(String(contentPreferences.ageRestriction))
          ? contentPreferences.ageRestriction
          : 'all',
        contentFilters: {
          showMature: !!contentPreferences?.contentFilters?.showMature,
          showSensitive: !!contentPreferences?.contentFilters?.showSensitive,
          showViolence: !!contentPreferences?.contentFilters?.showViolence,
          showNSFW: !!contentPreferences?.contentFilters?.showNSFW
        },
        languagePreference: allowedLangs.has(String(contentPreferences.languagePreference || '').toLowerCase())
          ? String(contentPreferences.languagePreference).toLowerCase()
          : 'en'
      };
      updateData.contentPreferences = nextContentPreferences;
    }

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      updateData,
      { new: true, select: '-password' }
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      id: user._id,
      username: user.username,
      email: user.email,
      verified: user.verified,
      bio: user.bio,
      profilePicture: user.profilePicture,
      followers: user.followers,
      following: user.following,
      postsCount: user.postsCount,
      createdAt: user.createdAt,
      isProfilePublic: user.isProfilePublic,
      isPostsPublic: user.isPostsPublic,
      requireFollowerApproval: user.requireFollowerApproval,
      theme: user.theme,
      contentPreferences: user.contentPreferences,
      pinnedPosts: user.pinnedPosts
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/profile/picture
router.post('/picture', authenticateToken, uploadAvatar.single('profilePicture'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Profile picture file is required' });
    }

    const profilePictureUrl = `${req.protocol}://${req.get('host')}/uploads/avatars/${req.file.filename}`;

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { profilePicture: profilePictureUrl },
      { new: true, select: '-password' }
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      id: user._id,
      username: user.username,
      email: user.email,
      verified: user.verified,
      bio: user.bio,
      profilePicture: user.profilePicture,
      followers: user.followers,
      following: user.following,
      postsCount: user.postsCount,
      createdAt: user.createdAt,
      isProfilePublic: user.isProfilePublic,
      isPostsPublic: user.isPostsPublic,
      requireFollowerApproval: user.requireFollowerApproval,
      theme: user.theme,
      contentPreferences: user.contentPreferences,
      pinnedPosts: user.pinnedPosts
    });
  } catch (error) {
    console.error('Profile picture upload error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/profile/search-users
router.get('/search-users', authenticateToken, async (req, res) => {
  try {
    const { q } = req.query;
    const currentUserId = req.user.userId;

    if (!q || q.trim().length < 1) {
      return res.json([]);
    }

    const users = await User.find({
      $and: [
        { _id: { $ne: currentUserId } },
        {
          $or: [
            { username: { $regex: q, $options: 'i' } },
            { email: { $regex: q, $options: 'i' } }
          ]
        }
      ]
    })
    .select('username profilePicture verified followers')
    .limit(10);

    const results = users.map(user => ({
      id: user._id,
      username: user.username,
      profilePicture: user.profilePicture,
      verified: user.verified,
      isFollowing: user.followers.includes(currentUserId)
    }));

    res.json(results);
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/profile/download-data - GDPR: Download user data
router.get('/download-data', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    // Get user profile (without password)
    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get user's posts
    const posts = await Post.find({ user: userId }).sort({ createdAt: -1 });

    // Get notifications (both sent and received)
    const notifications = await Notification.find({
      $or: [{ sender: userId }, { recipient: userId }]
    }).sort({ createdAt: -1 });

    // Get user followers (usernames)
    const followers = await User.find({ followers: userId }).select('username profilePicture createdAt');

    // Get user following (usernames)
    const following = await User.find({ following: userId }).select('username profilePicture createdAt');

    // Compile all data
    const userData = {
      exportDate: new Date().toISOString(),
      gdprNote: 'This data was exported in compliance with GDPR regulations.',
      profile: {
        id: user._id,
        username: user.username,
        email: user.email,
        bio: user.bio,
        profilePicture: user.profilePicture,
        verified: user.verified,
        isProfilePublic: user.isProfilePublic,
        isPostsPublic: user.isPostsPublic,
        requireFollowerApproval: user.requireFollowerApproval,
        twoFactorEnabled: user.twoFactorEnabled,
        notifications: user.notifications,
        theme: user.theme,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      },
      stats: {
        postsCount: user.postsCount,
        followersCount: user.followers.length,
        followingCount: user.following.length
      },
      posts: posts.map(post => ({
        id: post._id,
        content: post.content,
        media: post.media,
        likes: post.likes,
        comments: post.comments,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt
      })),
      notifications: notifications.map(notification => ({
        id: notification._id,
        type: notification.type,
        message: notification.message,
        sender: notification.sender,
        recipient: notification.recipient,
        read: notification.read,
        createdAt: notification.createdAt
      })),
      followers: followers.map(f => ({
        username: f.username,
        profilePicture: f.profilePicture,
        followedAt: f.createdAt
      })),
      following: following.map(f => ({
        username: f.username,
        profilePicture: f.profilePicture,
        followedAt: f.createdAt
      }))
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=fyhive-data-${user.username}-${new Date().toISOString().split('T')[0]}.json`);
    res.json(userData);
  } catch (error) {
    console.error('Download data error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/profile/:userId
router.get('/:userId/following', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const viewerId = req.user.userId;
    const targetUserId = userId === 'me' ? viewerId : userId;

    const targetUser = await User.findById(targetUserId).select('followers following isProfilePublic');
    if (!targetUser) return res.status(404).json({ error: 'User not found' });

    const isOwn = targetUserId.toString() === viewerId.toString();
    const canView = isOwn
      || targetUser.isProfilePublic
      || targetUser.followers.some((id) => id.toString() === viewerId.toString());
    if (!canView) return res.status(403).json({ error: 'Profile is private' });

    const followingUsers = await User.find({ _id: { $in: targetUser.following || [] } })
      .select('username profilePicture verified')
      .sort({ username: 1 });

    res.json(followingUsers.map((u) => ({
      id: u._id,
      username: u.username,
      profilePicture: u.profilePicture || '/default-avatar.png',
      verified: !!u.verified
    })));
  } catch (error) {
    console.error('Following list error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/profile/:userId
router.get('/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const viewerId = req.user.userId;

    // Check if viewing own profile
    if (userId === viewerId) {
      return res.redirect('/api/profile');
    }

    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check privacy settings
    const isFollower = user.followers.some((id) => id.toString() === viewerId.toString());
    const canView = user.isProfilePublic || isFollower;

    if (!canView) {
      return res.status(403).json({ error: 'Profile is private' });
    }

    // Track visitor if not already visited recently (within 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentVisit = user.recentVisitors.find(
      visitor => visitor.viewerId.toString() === viewerId && visitor.viewedAt > sevenDaysAgo
    );

    if (!recentVisit) {
      // Remove old entries and add new visit
      user.recentVisitors = user.recentVisitors.filter(
        visitor => visitor.viewedAt > sevenDaysAgo
      );
      user.recentVisitors.unshift({ viewerId, viewedAt: new Date() });
      user.recentVisitors = user.recentVisitors.slice(0, 10); // Keep only 10 recent
      await user.save();
    }

    res.json({
      id: user._id,
      username: user.username,
      email: user.email,
      verified: user.verified,
      bio: user.bio,
      profilePicture: user.profilePicture,
      followers: user.followers,
      following: user.following,
      postsCount: user.postsCount,
      createdAt: user.createdAt,
      isProfilePublic: user.isProfilePublic,
      isPostsPublic: user.isPostsPublic,
      requireFollowerApproval: user.requireFollowerApproval,
      isFollowedByViewer: isFollower
    });
  } catch (error) {
    console.error('Profile view error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/profile/:userId/follow
router.post('/:userId/follow', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.userId;

    if (userId === currentUserId) {
      return res.status(400).json({ error: 'Cannot follow yourself' });
    }

    const targetUser = await User.findById(userId);
    const currentUser = await User.findById(currentUserId);

    if (!targetUser || !currentUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (currentUser.following.includes(userId)) {
      return res.status(400).json({ error: 'Already following this user' });
    }

    // Add to following and followers
    currentUser.following.push(userId);
    targetUser.followers.push(currentUserId);

    await currentUser.save();
    await targetUser.save();

    // Create notification for followed user
    const notification = new Notification({
      recipient: userId,
      sender: currentUserId,
      type: 'follow',
      message: 'started following you'
    });
    await notification.save();

    res.json({ message: 'Successfully followed user', isFollowing: true });
  } catch (error) {
    console.error('Follow user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/profile/:userId/follow
router.delete('/:userId/follow', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.userId;

    const targetUser = await User.findById(userId);
    const currentUser = await User.findById(currentUserId);

    if (!targetUser || !currentUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!currentUser.following.includes(userId)) {
      return res.status(400).json({ error: 'Not following this user' });
    }

    // Remove from following and followers
    currentUser.following = currentUser.following.filter(id => id.toString() !== userId);
    targetUser.followers = targetUser.followers.filter(id => id.toString() !== currentUserId);

    await currentUser.save();
    await targetUser.save();

    res.json({ message: 'Successfully unfollowed user', isFollowing: false });
  } catch (error) {
    console.error('Unfollow user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/profile - Delete user account
router.delete('/', authenticateToken, async (req, res) => {
  try {
    const { password } = req.body;
    const userId = req.user.userId;

    if (!password) {
      return res.status(400).json({ error: 'Password is required' });
    }

    // Get user to verify password
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    // Delete all user's posts
    await Post.deleteMany({ user: userId });

    // Delete all notifications sent by or to this user
    await Notification.deleteMany({
      $or: [
        { sender: userId },
        { recipient: userId }
      ]
    });

    // Remove user from all followers/following lists
    await User.updateMany(
      { followers: userId },
      { $pull: { followers: userId } }
    );
    await User.updateMany(
      { following: userId },
      { $pull: { following: userId } }
    );

    // Delete the user
    await User.findByIdAndDelete(userId);

    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/profile/download-data - GDPR: Download user data
router.get('/download-data', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    // Get user profile (without password)
    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get user's posts
    const posts = await Post.find({ user: userId }).sort({ createdAt: -1 });

    // Get notifications (both sent and received)
    const notifications = await Notification.find({
      $or: [{ sender: userId }, { recipient: userId }]
    }).sort({ createdAt: -1 });

    // Get user followers (usernames)
    const followers = await User.find({ followers: userId }).select('username profilePicture createdAt');

    // Get user following (usernames)
    const following = await User.find({ following: userId }).select('username profilePicture createdAt');

    // Compile all data
    const userData = {
      exportDate: new Date().toISOString(),
      gdprNote: 'This data was exported in compliance with GDPR regulations.',
      profile: {
        id: user._id,
        username: user.username,
        email: user.email,
        bio: user.bio,
        profilePicture: user.profilePicture,
        verified: user.verified,
        isProfilePublic: user.isProfilePublic,
        isPostsPublic: user.isPostsPublic,
        requireFollowerApproval: user.requireFollowerApproval,
        twoFactorEnabled: user.twoFactorEnabled,
        notifications: user.notifications,
        theme: user.theme,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      },
      stats: {
        postsCount: user.postsCount,
        followersCount: user.followers.length,
        followingCount: user.following.length
      },
      posts: posts.map(post => ({
        id: post._id,
        content: post.content,
        media: post.media,
        likes: post.likes,
        comments: post.comments,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt
      })),
      notifications: notifications.map(notification => ({
        id: notification._id,
        type: notification.type,
        message: notification.message,
        sender: notification.sender,
        recipient: notification.recipient,
        read: notification.read,
        createdAt: notification.createdAt
      })),
      followers: followers.map(f => ({
        username: f.username,
        profilePicture: f.profilePicture,
        followedAt: f.createdAt
      })),
      following: following.map(f => ({
        username: f.username,
        profilePicture: f.profilePicture,
        followedAt: f.createdAt
      }))
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=fyhive-data-${user.username}-${new Date().toISOString().split('T')[0]}.json`);
    res.json(userData);
  } catch (error) {
    console.error('Download data error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
