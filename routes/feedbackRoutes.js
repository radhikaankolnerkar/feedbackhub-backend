const express = require('express');
const mongoose = require('mongoose');
const Feedback = require('../models/Feedback');

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/feedback - Submit new feedback
router.post('/', async (req, res) => {
  try {
    const { fullName, email, subject, rating, message } = req.body;

    if (!fullName || !email || !subject || rating === undefined || !message) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required.',
      });
    }

    if (!EMAIL_REGEX.test(String(email).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be a whole number between 1 and 5.',
      });
    }

    if (String(message).trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Feedback message must contain at least 10 characters.',
      });
    }

    const newFeedback = await Feedback.create({
      fullName: String(fullName).trim(),
      email: String(email).trim(),
      subject: String(subject).trim(),
      rating: numericRating,
      message: String(message).trim(),
    });

    return res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully.',
      data: newFeedback,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstMessage = Object.values(error.errors)[0]?.message || 'Validation failed.';
      return res.status(400).json({
        success: false,
        message: firstMessage,
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Failed to submit feedback. Please try again later.',
    });
  }
});

// GET /api/feedback - Get all feedback records (latest first)
router.get('/', async (req, res) => {
  try {
    const feedbacks = await Feedback.find().sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: feedbacks.length,
      data: feedbacks,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch feedback records.',
    });
  }
});

// GET /api/feedback/:id - Get a single feedback record
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid feedback ID format.',
      });
    }

    const feedback = await Feedback.findById(id);

    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: feedback,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve feedback record.',
    });
  }
});

// DELETE /api/feedback/:id - Delete feedback
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid feedback ID format.',
      });
    }

    const deletedFeedback = await Feedback.findByIdAndDelete(id);

    if (!deletedFeedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Feedback deleted successfully.',
      data: deletedFeedback,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete feedback.',
    });
  }
});

module.exports = router;
