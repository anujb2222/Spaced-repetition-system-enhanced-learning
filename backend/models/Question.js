const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  questionText: { type: String, required: true },
  answerText: { type: String, required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: String, required: true, trim: true },
  topic: { type: String, required: true, trim: true },
  
  // --- These fields are required for diagrams ---
  questionType: { 
    type: String, 
    enum: ['text', 'image'],
    default: 'text',
    required: true
  },
  imageUrl: { 
    type: String, 
    required: false // Only required if questionType is 'image'
  },
  // ---------------------------------------------
  
  isImproper: { 
    type: Boolean,
    default: false,
    index: true 
  },
  repetitions: { type: Number, default: 0 },
  easeFactor: { type: Number, default: 2.5 },
  interval: { type: Number, default: 0 },
  nextReviewDate: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now },
});

// Add validation: imageUrl is required if questionType is 'image'
questionSchema.path('imageUrl').validate(function(value) {
  if (this.questionType === 'image') {
    return typeof value === 'string' && value.length > 0;
  }
  return true;
}, 'Image URL is required for image-based questions.');


module.exports = mongoose.model('Question', questionSchema);