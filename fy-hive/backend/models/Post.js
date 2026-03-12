const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  text: {
    type: String,
    maxlength: 500,
    validate: {
      validator: function(value) {
        return value || this.files.length > 0;
      },
      message: 'Post must have text or files'
    }
  },
  tags: [{ type: String }],
  visibility: {
    type: String,
    enum: ['public', 'followers_only', 'private', 'custom'],
    default: 'public'
  },
  visibilityUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  files: [{
    path: { type: String, required: true },
    mediaType: { type: String, enum: ['image', 'video'], required: true },
    mimeType: { type: String, required: true }
  }],
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  reactions: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    emoji: { type: String }
  }],
  comments: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    text: { type: String },
    replyTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    mentions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    createdAt: { type: Date, default: Date.now }
  }],
  saves: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  // Promotion metadata for featured/promoted posts
  promoted: {
    type: Boolean,
    default: false
  },
  promotion: {
    promotedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    promotedAt: { type: Date },
    reason: { type: String }
  },
  adminPinned: {
    type: Boolean,
    default: false
  },
  adminPinnedAt: {
    type: Date,
    default: null
  },
  sponsored: {
    type: Boolean,
    default: false
  },
  sponsoredMeta: {
    sponsorName: { type: String, default: '' },
    campaignId: { type: String, default: '' },
    ctaUrl: { type: String, default: '' }
  },
  mentions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  contentWarning: {
    enabled: { type: Boolean, default: false },
    reason: { type: String, default: '' }
  },
  analytics: {
    impressions: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
    engagements: { type: Number, default: 0 }
  },
  rankVariant: {
    type: String,
    enum: ['control', 'engagement_boost'],
    default: 'control'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for faster queries
postSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
