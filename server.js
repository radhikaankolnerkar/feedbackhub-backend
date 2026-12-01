const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const feedbackRoutes = require('./routes/feedbackRoutes');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// CORS: allow only the deployed frontend and local dev
const allowedOrigins = [
  process.env.FRONTEND_URL || 'https://feedbackhub-frontend.vercel.app',
  'http://localhost:5173',
];

// Middleware
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Reusable MongoDB connection (works for both local & Vercel serverless)
let isConnected = false;

const connectDB = async () => {
  if (isConnected || mongoose.connection.readyState === 1) {
    isConnected = true;
    return;
  }

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri || mongoUri === 'YOUR_MONGODB_ATLAS_CONNECTION_STRING') {
    throw new Error(
      'MONGO_URI is not configured. Please set MONGO_URI in your environment variables.'
    );
  }

  await mongoose.connect(mongoUri, {
    dbName: 'feedbackhub',
  });
  isConnected = true;
  console.log('Connected to MongoDB Atlas (database: feedbackhub)');
};

// Ensure DB is connected before handling API requests
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    res.status(500).json({
      success: false,
      message: 'Database connection failed.',
    });
  }
});

// Health check route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to FeedbackHub API',
  });
});

// API Routes
app.use('/api/feedback', feedbackRoutes);
app.use('/feedback', feedbackRoutes);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found.`,
  });
});

// Global error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

// Start local server only when not running on Vercel
if (!process.env.VERCEL) {
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
      });
    })
    .catch((error) => {
      console.error('MongoDB connection failed:', error.message);
      process.exit(1);
    });
}

module.exports = app;