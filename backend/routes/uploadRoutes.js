const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();

// Configure multer storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); // The destination folder for uploads
  },
  filename: function (req, file, cb) {
    // Create a unique filename
    cb(null, Date.now() + '-' + file.originalname);
  }
});

// File filter to accept only PDFs
const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    // Reject the file with a specific error message
    cb(new Error('Not a PDF file! Please upload only PDFs.'), false);
  }
};

const upload = multer({ storage: storage, fileFilter: fileFilter });

// POST endpoint to upload PDF file
// This is now wrapped in a function to handle multer errors gracefully
const uploadMiddleware = upload.single('file');

router.post('/upload', (req, res) => {
  uploadMiddleware(req, res, function (err) {
    if (err instanceof multer.MulterError) {
      // A Multer error occurred when uploading (e.g., file too large)
      return res.status(400).json({ message: `Multer upload error: ${err.message}` });
    } else if (err) {
      // An unknown error occurred (like our custom fileFilter error)
      return res.status(400).json({ message: err.message });
    }

    // Everything went fine, file is uploaded
    if (!req.file) {
      return res.status(400).json({ message: 'No file was uploaded.' });
    }
    
    res.status(200).json({ 
      message: 'File uploaded successfully.', 
      filename: req.file.filename 
    });
  });
});

module.exports = router;
