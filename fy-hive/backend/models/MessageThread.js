const mongoose = require('mongoose');

const messageThreadSchema = new mongoose.Schema({
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }],
  initiator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isGroup: {
    type: Boolean,
    default: false
  },
  groupName: {
    type: String,
    default: ''
  },
  groupAvatar: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined'],
    default: 'pending'
  },
  pinnedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  lastMessage: {
    type: String,
    default: ''
  },
  lastMessageAt: {
    type: Date,
    default: Date.now
  },
  lastMessageSender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  buzzDays: {
    type: Number,
    default: 0
  },
  buzzHighestDays: {
    type: Number,
    default: 0
  },
  buzzLastQualifiedDay: {
    type: String,
    default: null
  },
  buzzLastQualifiedAt: {
    type: Date,
    default: null
  },
  buzzWarningNotifiedAt: {
    type: Date,
    default: null
  },
  buzzMissingParticipants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  buzzShieldCount: {
    type: Number,
    default: 0
  },
  buzzShieldHistory: [{
    type: {
      type: String,
      enum: ['earned', 'purchased', 'used'],
      required: true
    },
    amount: {
      type: Number,
      default: 1
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false
    },
    note: {
      type: String,
      default: ''
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  buzzLevel: {
    type: String,
    enum: ['new', 'buzz_buddies', 'honey_friends', 'nectar_partners', 'hive_bonded', 'royal_hive', 'queens_circle', 'eternal_colony'],
    default: 'new'
  }
}, {
  timestamps: true
});

messageThreadSchema.index({ participants: 1, lastMessageAt: -1 });
messageThreadSchema.index({ initiator: 1, recipient: 1 }, { unique: true });

module.exports = mongoose.model('MessageThread', messageThreadSchema);
