const mongoose = require('mongoose');

const reviewLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true // Index for faster lookups by user
  },
  question: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question',
    required: true,
  },
  // Store subject/topic directly for easier analysis later, avoiding extra lookups
  subject: {
    type: String,
    required: true,
    index: true // Index for faster lookups by subject
  },
  topic: {
    type: String,
    required: true,
  },
  quality: { // The score (0-5) the user provided
    type: Number,
    required: true,
    min: 0,
    max: 5,
  },
  reviewedAt: {
    type: Date,
    default: Date.now,
    index: true // Index for potential time-based analysis
  },
});

module.exports = mongoose.model('ReviewLog', reviewLogSchema);
