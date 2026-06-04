const express = require('express');
const router = express.Router();
const Question = require('../models/Question');
const multer = require('multer'); // <--- Make sure you ran npm install multer
const axios = require('axios');     // <--- Make sure you ran npm install axios
const FormData = require('form-data'); // <--- Make sure you ran npm install form-data

// Use multer to handle file in memory
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const FLASK_API_URL = "http://localhost:5001/process-pdf"; // Python server URL

// --- NEW Orchestration Endpoint ---
// React calls this single route
router.post('/process-and-save', upload.single('file'), async (req, res) => {
  console.log("--- Orchestration request received at /api/nlp/process-and-save ---");
  
  try {
    const { user, subject, topic } = req.body;
    const file = req.file;

    if (!file || !user || !subject || !topic) {
      console.error("Validation Error: Missing file, user, subject, or topic.");
      return res.status(400).json({ message: 'Missing file, user, subject, or topic.' });
    }

    console.log(`Orchestrating for Subject: ${subject}, Topic: ${topic}`);

    // --- Step 1: Forward file to Python AI Service ---
    console.log("Step 1/2: Sending file to Python service...");
    const form = new FormData();
    form.append('file', file.buffer, { filename: file.originalname });
    
    // Set a long timeout for the Python service
    const nlpResponse = await axios.post(FLASK_API_URL, form, {
      headers: { ...form.getHeaders() },
      timeout: 300000 // 5 minute timeout
    });

    const nlpData = nlpResponse.data;
    if (nlpResponse.status !== 200 || !nlpData) {
      throw new Error(nlpData.error || 'NLP service failed to process the PDF.');
    }
    
    const { text_questions, image_questions } = nlpData;
    console.log("Step 2/2: Received data from Python service. Saving to database...");

    // --- Step 2: Save the results to MongoDB ---
    const hasTextQuestions = Array.isArray(text_questions) && text_questions.length > 0;
    const hasImageQuestions = Array.isArray(image_questions) && image_questions.length > 0;

    if (!hasTextQuestions && !hasImageQuestions) {
      console.log("No questions (text or diagram) were generated.");
      return res.status(200).json({ message: 'No new text or diagram questions were found to save.' });
    }

    const all_questions_to_save = [];

    // Process text questions
    if (hasTextQuestions) {
      const processedTextQs = text_questions.map(q => {
        if (!q.question || !q.answer) return null;
        return {
          questionText: q.question,
          answerText: q.answer,
          user, subject, topic,
          questionType: 'text'
        };
      }).filter(p => p !== null);
      all_questions_to_save.push(...processedTextQs);
      console.log(`Processed ${processedTextQs.length} text questions.`);
    }

    // Process image questions
    if (hasImageQuestions) {
      const processedImageQs = image_questions.map(q => {
        if (!q.question || !q.answer || !q.imageUrl) return null;
        return {
          questionText: q.question,
          answerText: q.answer,
          imageUrl: q.imageUrl,
          user, subject, topic,
          questionType: 'image'
        };
      }).filter(p => p !== null);
      all_questions_to_save.push(...processedImageQs);
      console.log(`Processed ${processedImageQs.length} image questions.`);
    }

    // Save all to database
    if (all_questions_to_save.length > 0) {
      await Question.insertMany(all_questions_to_save);
      console.log(`Successfully saved ${all_questions_to_save.length} total questions to DB.`);
      return res.status(201).json({
          message: `Successfully saved ${all_questions_to_save.length} total questions (text and diagram) to "${topic}".`,
      });
    } else {
      return res.status(200).json({ message: 'No valid questions were processed to save.' });
    }

  } catch (error) {
    console.error('--- FATAL ORCHESTRATION ERROR ---');
    if (error.response) {
      // Error from the Python service
      console.error('Error from Python Service:', error.response.data);
      return res.status(error.response.status || 500).json(error.response.data);
    } else if (error.name === 'ValidationError') {
      console.error('Mongoose Validation Error:', error.message);
      const errors = Object.values(error.errors).map(el => el.message);
      return res.status(400).json({ message: `Validation Error: ${errors.join(', ')}` });
    }
    console.error('Internal Server Error:', error);
    res.status(500).json({ message: 'An internal server error occurred during orchestration.' });
  }
});

module.exports = router;