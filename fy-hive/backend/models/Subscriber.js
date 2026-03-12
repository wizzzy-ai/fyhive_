const mongoose = require('mongoose');

const subscriberSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  subscribedAt: {
    type: Date,
    default: Date.now
  },
  unsubscribed: {
    type: Boolean,
    default: false
  },
  unsubscribedAt: {
    type: Date,
    default: null
  }
});

// Index for faster email lookups
subscriberSchema.index({ email: 1 });

module.exports = mongoose.model('Subscriber', subscriberSchema);
