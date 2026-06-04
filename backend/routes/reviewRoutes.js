const express = require('express');
const router = express.Router();
const Question = require('../models/Question');
const ReviewLog = require('../models/ReviewLog'); // Correct path from 'routes' folder

console.log("✅ reviewRoutes.js loaded successfully.");

/**
 * Calculates SM-2 spaced repetition parameters.
 */
function calculateSpacedRepetition(repetitions, easeFactor, interval, quality) {
  if (quality < 3) {
    repetitions = 0;
    interval = 1;
  } else {
    easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    if (easeFactor < 1.3) easeFactor = 1.3;
    repetitions += 1;
    if (repetitions === 1) interval = 1;
    else if (repetitions === 2) interval = 6;
    else interval = Math.round(interval * easeFactor);
  }
  if (quality >= 3 && interval < 1) {
      interval = 1;
  }
  return { repetitions, easeFactor, interval };
}

// POST /api/review/:id - Handles a user's review and LOGS it
router.post('/:id', async (req, res) => {
  const { quality } = req.body;
  const questionId = req.params.id;
  console.log(`Received review for Q: ${questionId} with quality: ${quality}`); 

  if (quality === undefined || quality < 0 || quality > 5) {
    console.error(`Invalid quality score received: ${quality}`);
    return res.status(400).json({ message: 'Review quality must be a number between 0 and 5.' });
  }

  try {
    const question = await Question.findById(questionId);
    if (!question) {
      console.error(`Question not found: ${questionId}`);
      return res.status(404).json({ message: 'Question not found.' });
    }

    const { repetitions, easeFactor, interval } = calculateSpacedRepetition(
      question.repetitions, question.easeFactor, question.interval, quality
    );
    console.log(`  -> New SR params: Reps=${repetitions}, EF=${easeFactor.toFixed(2)}, Interval=${interval}`);

    const now = new Date();
    const nextReviewDate = new Date(now.getTime() + interval * 24 * 60 * 60 * 1000); 
    console.log(`  -> Next review date calculated: ${nextReviewDate.toISOString()}`);

    question.repetitions = repetitions;
    question.easeFactor = easeFactor;
    question.interval = interval;
    question.nextReviewDate = nextReviewDate;

    await question.save();
    console.log(`  -> Question ${questionId} updated successfully.`);

    try {
        const newLog = await ReviewLog.create({
            user: question.user,
            question: question._id,
            subject: question.subject,
            topic: question.topic,
            quality: quality,
            reviewedAt: now,
        });
        console.log(`  -> Logged review successfully! Log ID: ${newLog._id}`); 
    } catch(logError) {
        console.error(`  -> *** FAILED to log review for question ${questionId}:`, logError);
    }

    res.json({ message: 'Question review updated successfully.', question });

  } catch (error) {
    console.error(`Error processing review for question ${questionId}:`, error);
    res.status(500).json({ message: 'Server error while updating review.' });
  }
});

module.exports = router;