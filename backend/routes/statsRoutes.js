const express = require('express');
const router = express.Router();
const ReviewLog = require('../models/ReviewLog');
const mongoose = require('mongoose');

// GET /api/stats/user/:userId/performance - Analyze review performance
router.get('/user/:userId/performance', async (req, res) => {
  const { userId } = req.params;

  try {
    console.log(`Fetching performance stats for user: ${userId}`);
    
    // --- Aggregation Pipeline ---
    const performanceAggregation = ReviewLog.aggregate([
      // 1. Match logs for the specific user
      { $match: { user: new mongoose.Types.ObjectId(userId) } },
      
      // 2. Group by Subject and Topic (for detailed breakdown)
      { $group: {
          _id: { subject: "$subject", topic: "$topic" },
          averageQuality: { $avg: "$quality" },
          reviewCount: { $sum: 1 }
      }},
      
      // 3. Group again by Subject (for subject averages)
      { $group: {
          _id: "$_id.subject",
          topics: { $push: { topicName: "$_id.topic", averageQuality: "$averageQuality", reviewCount: "$reviewCount" } },
          subjectAverageQuality: { $avg: "$averageQuality" },
          subjectReviewCount: { $sum: "$reviewCount" }
      }},
      // 4. Sort subjects alphabetically
      { $sort: { _id: 1 } },
      // 5. Project final shape for subject breakdown
      { $project: { _id: 0, subject: "$_id", subjectAverageQuality: 1, subjectReviewCount: 1, topics: 1 } }
    ]);

    // --- NEW: Aggregation Pipeline for Quality Distribution (Pie Chart) ---
     const qualityDistributionAggregation = ReviewLog.aggregate([
         // 1. Match logs for the specific user
         { $match: { user: new mongoose.Types.ObjectId(userId) } },
         // 2. Group by the quality score itself
         { $group: {
             _id: "$quality", // Group by the quality value (0, 1, 2, 3, 4, 5)
             count: { $sum: 1 } // Count how many reviews have this score
         }},
         // 3. Sort by quality score
         { $sort: { _id: 1 } }
     ]);

    // --- Execute both aggregations concurrently ---
    const [performanceData, qualityDistributionData] = await Promise.all([
        performanceAggregation,
        qualityDistributionAggregation
    ]);

    console.log(`Found ${performanceData.length} subjects with performance data.`);
    console.log(`Found ${qualityDistributionData.length} distinct quality scores.`);

    // --- Process Results ---
    const weakThreshold = 2.8;
    const strongThreshold = 4.0;

    const analysis = {
        subjects: performanceData,
        strongSubjects: performanceData
            .filter(s => s.subjectAverageQuality >= strongThreshold && s.subjectReviewCount > 3)
            .sort((a, b) => b.subjectAverageQuality - a.subjectAverageQuality),
        weakSubjects: performanceData
            .filter(s => s.subjectAverageQuality < weakThreshold && s.subjectReviewCount > 3)
            .sort((a, b) => a.subjectAverageQuality - b.subjectAverageQuality),
        // Add the quality distribution data needed for the pie chart
        qualityDistribution: qualityDistributionData.map(item => ({ quality: item._id, count: item.count }))
    };

    res.json(analysis);

  } catch (error) {
    console.error(`Error fetching performance stats for user ${userId}:`, error);
    res.status(500).json({ message: 'Server error fetching performance statistics.' });
  }
});

module.exports = router;