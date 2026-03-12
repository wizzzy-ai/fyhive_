const mongoose = require('mongoose');

const newsletterSchema = new mongoose.Schema({
  subject: {
    type: String,
    required: true,
    trim: true
  },
  content: {
    type: String,
    required: true
  },
  htmlContent: {
    type: String,
    required: true
  },
  sentAt: {
    type: Date,
    default: null
  },
  sentTo: [{
    email: String,
    sentAt: Date,
    status: {
      type: String,
      enum: ['sent', 'failed'],
      default: 'sent'
    }
  }],
  totalRecipients: {
    type: Number,
    default: 0
  },
  opens: [{
    email: String,
    openedAt: Date,
    ip: String,
    userAgent: String
  }],
  clicks: [{
    email: String,
    linkId: String,
    linkUrl: String,
    clickedAt: Date,
    ip: String,
    userAgent: String
  }],
  unsubscribes: [{
    email: String,
    unsubscribedAt: Date,
    ip: String,
    userAgent: String
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for faster queries
newsletterSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Newsletter', newsletterSchema);
