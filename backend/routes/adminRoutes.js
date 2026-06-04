const express = require('express');
const router = express.Router();
const ReviewLog = require('../models/ReviewLog');
const User = require('../models/User');
const mongoose = require('mongoose');

// 1. GET /api/admin/student-performance
router.get('/student-performance', async (req, res) => {
  try {
    console.log("Admin: Fetching student performance stats...");

    const studentStats = await ReviewLog.aggregate([
      { $group: {
          _id: "$user",
          averageQuality: { $avg: "$quality" },
          reviewCount: { $sum: 1 }
      }},
      { $lookup: {
          from: User.collection.name,
          localField: "_id",
          foreignField: "_id",
          as: "userDetails"
      }},
      { $unwind: "$userDetails" },
      { 
        // --- THIS IS THE FIX ---
        // Find users who are explicitly 'student' OR who don't have the 'role' field at all (old users)
        $match: {
          $or: [
            { "userDetails.role": "student" },
            { "userDetails.role": { $exists: false } } 
          ]
        }
        // --- END FIX ---
      },
      { $project: {
          _id: 0,
          userId: "$_id",
          username: "$userDetails.username",
          averageQuality: 1,
          reviewCount: 1
      }},
      { $sort: { reviewCount: -1 } }
    ]);
    
    console.log(`Admin: Found ${studentStats.length} student performance records.`);
    res.json(studentStats);

  } catch (error) {
    console.error("Error fetching student performance:", error);
    res.status(500).json({ message: "Server error fetching student performance." });
  }
});

// 2. GET /api/admin/subject-difficulty
router.get('/subject-difficulty', async (req, res) => {
  try {
    console.log("Admin: Fetching subject difficulty stats...");

    const subjectStats = await ReviewLog.aggregate([
      // Add a lookup to join with users first
      {
        $lookup: {
          from: User.collection.name,
          localField: "user",
          foreignField: "_id",
          as: "userDetails"
        }
      },
      { $unwind: "$userDetails" },
      // Only include reviews from students (or users with no role)
      {
        $match: {
          $or: [
            { "userDetails.role": "student" },
            { "userDetails.role": { $exists: false } } 
          ]
        }
      },
      // Now, group by subject
      { $group: {
          _id: "$subject",
          averageQuality: { $avg: "$quality" },
          reviewCount: { $sum: 1 }
      }},
      { $match: { reviewCount: { $gte: 5 } } },
      { $sort: { averageQuality: 1 } },
      { $project: {
          _id: 0,
          subject: "$_id",
          averageQuality: 1,
          reviewCount: 1
      }}
    ]);
    
    console.log(`Admin: Found ${subjectStats.length} difficult subjects.`);
    res.json(subjectStats);

  } catch (error) {
    console.error("Error fetching subject difficulty:", error);
    res.status(500).json({ message: "Server error fetching subject difficulty." });
  }
});

module.exports = router;