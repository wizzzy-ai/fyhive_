require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});
app.use('/uploads', express.static('../uploads')); // Serve uploaded files

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fyhive', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(async () => {
  console.log('MongoDB connected');
  // Drop old indexes if they exist
  try {
    const Subscriber = require('./models/Subscriber');
    await Subscriber.collection.dropIndex('username_1').catch(() => {}); // Ignore if index doesn't exist
    console.log('Dropped old username index if it existed');
  } catch (error) {
    console.log('No old index to drop or error:', error.message);
  }
})
.catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/newsletter', require('./routes/newsletter'));
app.use('/api/register', require('./routes/register'));
app.use('/api/login', require('./routes/login'));
app.use('/api/forgot-password', require('./routes/forgot-password'));
const verifyRouter = require('./routes/verify');
app.use('/api/verify-otp', verifyRouter.verifyRoute);
app.use('/api/resend-otp', verifyRouter.resendRoute);
app.use('/api/profile', require('./routes/profile'));
app.use('/api/change-password', require('./routes/change-password'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/suggestions', require('./routes/suggestions'));
app.use('/api/two-factor', require('./routes/two-factor'));
app.use('/api/blocked-users', require('./routes/blocked-users'));
app.use('/api/login-history', require('./routes/login-history'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/bookmarks', require('./routes/bookmarks'));
app.use('/api/stream', require('./routes/stream'));
app.use('/api/users', require('./routes/users'));
app.use('/api/moderation', require('./routes/moderation'));
app.use('/api/messages', require('./routes/messages'));

// Root route
app.get('/', (req, res) => {
  res.json({ message: 'FYHIVE Backend Server is running!' });
});

// Start server only when run directly
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
