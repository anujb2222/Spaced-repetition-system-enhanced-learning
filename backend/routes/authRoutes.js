const express = require('express');
const router = express.Router();
const User = require('../models/User');

// POST /api/auth/register (For regular students)
router.post('/register', async (req, res) => {
  const { username, password } = req.body;
  try {
    const userExists = await User.findOne({ username });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists.' });
    }
    const user = await User.create({
      username,
      password,
      role: 'student' 
    });
    res.status(201).json({
      _id: user._id,
      username: user.username,
      message: 'User registered successfully.',
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error during registration.' });
  }
});

// --- NEW ROUTE: POST /api/auth/register-admin ---
router.post('/register-admin', async (req, res) => {
    const { username, password, secretKey } = req.body;

    // --- NEW DEBUGGING LOGS ---
    console.log("--- ADMIN REGISTRATION ATTEMPT ---");
    console.log("SERVER KEY IS:       ", process.env.ADMIN_SECRET_KEY);
    console.log("KEY FROM FRONTEND IS:", secretKey);
    console.log("Do they match? ", secretKey === process.env.ADMIN_SECRET_KEY);
    // -----------------------------

    // 1. Check the Secret Key
    if (secretKey !== process.env.ADMIN_SECRET_KEY) {
        console.log("Admin registration failed: Invalid secret key.");
        return res.status(401).json({ message: 'Invalid Admin Secret Key.' });
    }

    // 2. Check if user exists
    try {
        const userExists = await User.findOne({ username });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists.' });
        }

        // 3. Create the new admin user
        const user = await User.create({
            username,
            password,
            role: 'admin' // Set the role to 'admin'
        });

        res.status(201).json({
            _id: user._id,
            username: user.username,
            role: user.role,
            message: 'Admin user registered successfully.',
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error during admin registration.' });
    }
});


// POST /api/auth/login
router.post('/login', async (req, res) => {
  console.log('Login attempt received for user:', req.body.username);
  const { username, password } = req.body;
  try {
    const user = await User.findOne({ username });

    if (!user) {
      console.log('Login failed: User not found in database.');
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    console.log('User found in database. Comparing passwords...');
    const isMatch = await user.matchPassword(password);

    if (isMatch) {
      console.log('Passwords match. Login successful.');
      res.json({
        _id: user._id,
        username: user.username,
        role: user.role, // Send back the role
        message: 'Login successful.',
      });
    } else {
      console.log('Login failed: Passwords do not match.');
      res.status(401).json({ message: 'Invalid username or password.' });
    }
  } catch (error) {
    console.error('SERVER ERROR during login:', error);
    res.status(500).json({ message: 'Server error during login.' });
  }
});

module.exports = router;