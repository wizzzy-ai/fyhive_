const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: [
      'like',
      'comment',
      'follow',
      'message_request',
      'message_request_accepted',
      'message_request_declined',
      'buzz_warning',
      'buzz_milestone',
      'hive_warning',
      'story_like',
      'story_reshare',
      'mention',
      'reply',
      'feed_unread'
    ],
    required: true
  },
  post: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    required: false // Only for like/comment notifications
  },
  message: {
    type: String,
    required: true
  },
  thread: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MessageThread',
    required: false
  },
  actionStatus: {
    type: String,
    enum: ['pending', 'accepted', 'declined'],
    required: false
  },
  read: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for faster queries
notificationSchema.index({ recipient: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
