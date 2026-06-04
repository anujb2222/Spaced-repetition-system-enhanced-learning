// File: migration.js

require('dotenv').config();
const mongoose = require('mongoose');
const Question = require('./models/Question'); // Make sure this path is correct

const MONGO_URI = process.env.MONGO_URI;

const runMigration = async () => {
  if (!MONGO_URI) {
    console.error('FATAL ERROR: MONGO_URI is not defined in your .env file.');
    process.exit(1);
  }

  try {
    console.log('Connecting to database...');
    await mongoose.connect(MONGO_URI);
    console.log('Database connected successfully.');

    console.log('Searching for old questions to fix...');

    // This query finds all questions that are missing the 'topic' field.
    // These are the ones causing the "Unnamed Topic" bug.
    const brokenQuestions = await Question.find({ topic: { $exists: false } });

    if (brokenQuestions.length === 0) {
      console.log('No old questions found to fix. Your data is already in the correct format.');
      await mongoose.disconnect();
      return;
    }

    console.log(`Found ${brokenQuestions.length} questions to repair. Starting update...`);
    let updatedCount = 0;

    for (const doc of brokenQuestions) {
      // The old code incorrectly saved the PDF name in the 'subject' field.
      // We will move it to the correct 'topic' field and set a default subject.
      const oldSubjectValue = doc.subject; // This holds the PDF name
      
      doc.topic = oldSubjectValue;
      doc.subject = 'Imported From Old Version'; // A default subject folder
      
      await doc.save();
      updatedCount++;
    }

    console.log(`Successfully repaired ${updatedCount} questions.`);
    console.log('All your old data has been fixed.');

  } catch (error) {
    console.error('An error occurred during the migration:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Database connection closed.');
  }
};

runMigration();