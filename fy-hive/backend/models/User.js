const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  verified: {
    type: Boolean,
    default: false
  },
  verificationToken: {
    type: String,
    required: false
  },
  tokenExpiry: {
    type: Date,
    required: false
  },
  resendAttempts: {
    type: Number,
    default: 0
  },
  cooldownUntil: {
    type: Date,
    required: false
  },
  resetToken: {
    type: String,
    required: false
  },
  resetTokenExpiry: {
    type: Date,
    required: false
  },
  bio: {
    type: String,
    maxlength: 160,
    default: ''
  },
  profilePicture: {
    type: String,
    default: ''
  },
  followers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  following: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  postsCount: {
    type: Number,
    default: 0
  },
  isProfilePublic: {
    type: Boolean,
    default: true
  },
  isPostsPublic: {
    type: Boolean,
    default: true
  },
  requireFollowerApproval: {
    type: Boolean,
    default: false
  },
  notifications: {
    likes: { type: Boolean, default: true },
    comments: { type: Boolean, default: true },
    follows: { type: Boolean, default: true },
    newFollowers: { type: Boolean, default: true },
    newsletter: { type: Boolean, default: true }
  },
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  twoFactorSecret: {
    type: String,
    required: false
  },
  twoFactorBackupCodes: [{
    type: String
  }],
  blockedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  mutedStoryUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  hiddenPosts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post'
  }],
  mutedKeywords: [{
    type: String,
    lowercase: true,
    trim: true
  }],
  adPersonalizationOptOut: {
    type: Boolean,
    default: false
  },
  locale: {
    type: String,
    default: 'en-US'
  },
  timezone: {
    type: String,
    default: 'UTC'
  },
  rtlEnabled: {
    type: Boolean,
    default: false
  },
  loginHistory: [{
    loginAt: { type: Date, default: Date.now },
    ip: String,
    userAgent: String,
    location: String
  }],
  theme: {
    type: String,
    enum: ['light', 'dark', 'auto'],
    default: 'light'
  },
  recentVisitors: [{
    viewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    viewedAt: {
      type: Date,
      default: Date.now
    }
  }],
  pinnedPosts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post'
  }],
  buzzRestoreMonth: {
    type: String,
    default: ''
  },
  buzzRestoreCount: {
    type: Number,
    default: 0
  },
  // Content Preferences
  contentPreferences: {
    ageRestriction: {
      type: String,
      enum: ['all', '13+', '16+', '18+'],
      default: 'all'
    },
    contentFilters: {
      showMature: { type: Boolean, default: true },
      showSensitive: { type: Boolean, default: true },
      showViolence: { type: Boolean, default: true },
      showNSFW: { type: Boolean, default: false }
    },
    languagePreference: {
      type: String,
      default: 'en'
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for faster email lookups
userSchema.index({ email: 1 });

module.exports = mongoose.model('User', userSchema);
