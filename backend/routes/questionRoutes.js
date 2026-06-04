const express = require('express');
const router = express.Router();
const Question = require('../models/Question'); // Adjust path if needed
const mongoose = require('mongoose'); // Needed for ObjectId validation

// --- Base query filter to exclude improper questions ---
const properQuestionFilter = (userId) => ({
  user: userId,
  isImproper: { $ne: true } 
});

// GET all questions for a user (for the list view, shows all)
router.get('/user/:userId/all', async (req, res) => {
  try {
    const allQuestions = await Question.find({ user: req.params.userId }).sort({ subject: 1, topic: 1 });
    res.status(200).json(allQuestions);
  } catch (error) { res.status(500).json({ message: 'Server error fetching all questions.' }); }
});

// GET all unique subject names for a user (filters out improper ones)
router.get('/user/:userId/subjects', async (req, res) => {
    try {
      const subjects = await Question.distinct('subject', properQuestionFilter(req.params.userId));
      res.status(200).json(subjects.sort());
    } catch (error) { res.status(500).json({ message: 'Server error fetching subjects.' }); }
});

// GET dashboard stats (UPDATED to filter)
router.get('/user/:userId/stats', async (req, res) => {
  try {
    const { userId } = req.params;
    const allFilter = { user: userId };
    const dueFilter = { 
        ...properQuestionFilter(userId), 
        nextReviewDate: { $lte: new Date() } 
    };
    const totalQuestions = await Question.countDocuments(allFilter);
    const dueQuestions = await Question.countDocuments(dueFilter);
    res.status(200).json({ totalQuestions, dueQuestions });
  } catch (error) { res.status(500).json({ message: 'Server error fetching stats.' }); }
});

// GET *all* due questions for review (UPDATED to filter)
router.get('/user/:userId/due', async (req, res) => {
  try {
    const filter = {
        ...properQuestionFilter(req.params.userId),
        nextReviewDate: { $lte: new Date() }
    };
    const questions = await Question.find(filter);
    res.json(questions);
  } catch (error) { res.status(500).json({ message: 'Server error fetching due questions.' }); }
});

// --- Delete & Rename Routes ---
router.delete('/subject/:subjectName/user/:userId', async (req, res) => {
    try {
        const { subjectName, userId } = req.params;
        const result = await Question.deleteMany({ user: userId, subject: subjectName });
        if (result.deletedCount === 0) return res.status(404).json({ message: 'No questions found for this subject.' });
        res.status(200).json({ message: `Successfully deleted subject "${subjectName}".` });
    } catch (error) { res.status(500).json({ message: 'Server error while deleting subject.' }); }
});

router.delete('/subject/:subjectName/topic/:topicName/user/:userId', async (req, res) => {
    try {
        const { subjectName, topicName, userId } = req.params;
        const result = await Question.deleteMany({ user: userId, subject: subjectName, topic: topicName });
        if (result.deletedCount === 0) return res.status(404).json({ message: 'No questions found for this topic.' });
        res.status(200).json({ message: `Successfully deleted topic "${topicName}".` });
    } catch (error) { res.status(500).json({ message: 'Server error while deleting topic.' }); }
});

router.put('/subject/:oldName/user/:userId', async (req, res) => {
    try {
        const { oldName, userId } = req.params;
        const { newName } = req.body;
        if (!newName || !newName.trim()) return res.status(400).json({ message: 'New subject name is required.' });
        await Question.updateMany({ user: userId, subject: oldName }, { $set: { subject: newName.trim() } });
        res.status(200).json({ message: `Subject "${oldName}" was successfully renamed to "${newName}".` });
    } catch (error) { res.status(500).json({ message: 'Server error while renaming subject.' }); }
});

router.put('/subject/:subjectName/topic/:oldName/user/:userId', async (req, res) => {
    try {
        const { subjectName, oldName, userId } = req.params;
        const { newName } = req.body;
        if (!newName || !newName.trim()) return res.status(400).json({ message: 'New topic name is required.' });
        await Question.updateMany({ user: userId, subject: subjectName, topic: oldName }, { $set: { topic: newName.trim() } });
        res.status(200).json({ message: `Topic "${oldName}" was successfully renamed to "${newName}".` });
    } catch (error) { res.status(500).json({ message: 'Server error while renaming topic.' }); }
});


// --- ROUTES FOR FILTERED REVIEWS (UPDATED to filter) ---
router.get('/user/:userId/subject/:subjectName/due', async (req, res) => {
  try {
    const { userId, subjectName } = req.params;
    const filter = { ...properQuestionFilter(userId), subject: subjectName, nextReviewDate: { $lte: new Date() }, };
    const questions = await Question.find(filter);
    res.json(questions);
  } catch (error) { res.status(500).json({ message: 'Server error fetching due questions for subject.' }); }
});

router.get('/user/:userId/subject/:subjectName/topic/:topicName/due', async (req, res) => {
  try {
    const { userId, subjectName, topicName } = req.params;
    const filter = { ...properQuestionFilter(userId), subject: subjectName, topic: topicName, nextReviewDate: { $lte: new Date() }, };
    const questions = await Question.find(filter);
    res.json(questions);
  } catch (error) { res.status(500).json({ message: 'Server error fetching due questions for topic.' }); }
});

router.get('/user/:userId/subject/:subjectName/due/count', async (req, res) => {
    try {
      const { userId, subjectName } = req.params;
      const filter = { ...properQuestionFilter(userId), subject: subjectName, nextReviewDate: { $lte: new Date() }, };
      const count = await Question.countDocuments(filter);
      res.json({ count });
    } catch (error) { res.status(500).json({ message: 'Server error fetching due count for subject.' }); }
  });
  
router.get('/user/:userId/subject/:subjectName/topic/:topicName/due/count', async (req, res) => {
    try {
      const { userId, subjectName, topicName } = req.params;
      const filter = { ...properQuestionFilter(userId), subject: subjectName, topic: topicName, nextReviewDate: { $lte: new Date() }, };
      const count = await Question.countDocuments(filter);
      res.json({ count });
    } catch (error) { res.status(500).json({ message: 'Server error fetching due count for topic.' }); }
  });

// --- **THIS IS THE FIX** ---
// --- **THESE ROUTES WERE MISSING FROM THE FILE YOUR SERVER WAS RUNNING** ---

// DELETE a single question by its ID
// This handles requests like DELETE /api/questions/60b8...
router.delete('/:questionId', async (req, res) => {
    try {
        const { questionId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(questionId)) {
            return res.status(400).json({ message: 'Invalid question ID format.' });
        }
        const deletedQuestion = await Question.findByIdAndDelete(questionId);
        if (!deletedQuestion) {
            return res.status(404).json({ message: 'Question not found.' });
        }
        res.status(200).json({ message: 'Question deleted successfully.' });
    } catch (error) {
        console.error('Error deleting question:', error);
        res.status(500).json({ message: 'Server error deleting question.' });
    }
});

// FLAG a single question as improper
// This handles requests like POST /api/questions/60b8.../flag-improper
router.post('/:questionId/flag-improper', async (req, res) => {
    try {
        const { questionId } = req.params;
        
        if (!mongoose.Types.ObjectId.isValid(questionId)) {
            return res.status(400).json({ message: 'Invalid question ID format.' });
        }

        const question = await Question.findById(questionId);
        if (!question) {
            return res.status(404).json({ message: 'Question not found.' });
        }

        question.isImproper = true;
        question.repetitions = 0;
        question.interval = 0;
        question.nextReviewDate = new Date(new Date().setFullYear(new Date().getFullYear() + 100));

        await question.save();
        
        console.log(`Flagged question ${questionId} as improper.`);
        res.status(200).json({ message: 'Question flagged as improper and removed from review.' });
    } catch (error) {
        console.error('Error flagging question:', error);
        res.status(500).json({ message: 'Server error flagging question.' });
    }
});
// --- END OF FIX ---

module.exports = router;