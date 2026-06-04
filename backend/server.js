// --- Step 1: LOAD ENVIRONMENT VARIABLES FIRST ---
require('dotenv').config();

// --- Step 2: Import Core Libraries ---
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');


// --- Step 3: Import Your Route Files ---
const authRoutes = require('./routes/authRoutes');
const questionRoutes = require('./routes/questionRoutes');
const nlpRoutes = require('./routes/nlpRoutes');
const reviewRoutes = require('./routes/reviewRoutes'); // Ensure this path is correct
const statsRoutes = require('./routes/statsRoutes');   // Ensure this path is correct
const adminRoutes = require('./routes/adminRoutes');   // Ensure this path is correct

// Initialize the Express application
const app = express();

// --- Step 4: Core Middleware Registration ---
app.use(cors());
app.use(express.json());

// --- Step 5: Connect to Database ---
const mongoUri = process.env.MONGO_URI;
if (!mongoUri) {
  console.error('FATAL ERROR: MONGO_URI is not defined in the .env file.');
  process.exit(1);
}

// Connect without deprecated options
mongoose.connect(mongoUri)
  .then(() => console.log('MongoDB connected successfully.'))
  .catch((err) => console.error('MongoDB connection error:', err));

// --- Step 6: Router Registration ---
app.use('/api/auth', authRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/nlp', nlpRoutes);
app.use('/api/review', reviewRoutes); 
app.use('/api/stats', statsRoutes);
app.use('/api/admin', adminRoutes);

// --- Step 7: Server Listener ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Main backend server is running on port ${PORT}`);
});