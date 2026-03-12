const mongoose = require('mongoose');

const storySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  storyType: {
    type: String,
    enum: ['image', 'video', 'text', 'gif', 'voice', 'link', 'document'],
    default: 'image'
  },
  media: {
    path: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    mediaType: { type: String, enum: ['image', 'video', 'gif', 'voice', 'document', 'none'], default: 'image' },
    originalName: { type: String, default: '' },
    size: { type: Number, default: 0 },
    durationSec: { type: Number, default: 0 }
  },
  textContent: {
    type: String,
    default: '',
    maxlength: 700
  },
  linkUrl: {
    type: String,
    default: ''
  },
  backgroundColor: {
    type: String,
    default: '#1f1725'
  },
  caption: {
    type: String,
    default: '',
    maxlength: 160
  },
  privacy: {
    mode: {
      type: String,
      enum: ['contacts', 'contacts_except', 'only_share_with'],
      default: 'contacts'
    },
    except: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    only: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }]
  },
  viewers: [{
    viewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    viewedAt: {
      type: Date,
      default: Date.now
    }
  }],
  reactions: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    emoji: {
      type: String,
      default: '🐝'
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  resharesCount: {
    type: Number,
    default: 0
  },
  originalStory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Story',
    default: null
  },
  expiresAt: {
    type: Date,
    required: true
  }
}, {
  timestamps: true
});

storySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
storySchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Story', storySchema);
