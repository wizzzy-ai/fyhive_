const mongoose = require('mongoose');

const bookmarkFolderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  posts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Post' }],
  createdAt: { type: Date, default: Date.now }
});

bookmarkFolderSchema.index({ user: 1 });

module.exports = mongoose.model('BookmarkFolder', bookmarkFolderSchema);
