import React, { useState } from 'react';
import axios from 'axios';

function PdfUploader({ userId, onUploadSuccess }) {
  const [file, setFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleUpload = async () => {
    if (!file || !userId) {
      alert('Please select a file and ensure you are logged in.');
      return;
    }
    
    setIsProcessing(true);

    try {
      // Step 1: Send file to NLP service and wait for the final Q&A string.
      console.log('Sending PDF to NLP service for processing...');
      const formData = new FormData();
      formData.append('file', file);

      const nlpResponse = await axios.post('http://localhost:5001/process-pdf', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 300000, // 5 minute timeout for large documents
      });

      const { qa } = nlpResponse.data;
      if (!qa || qa.trim() === '') {
        alert('No questions could be generated from this PDF. Please try another file.');
        setIsProcessing(false);
        return;
      }
      
      console.log('Received Q&A pairs. Saving to the database...');

      // Step 2: Send the Q&A string to the main backend to be saved.
      const saveResponse = await axios.post('http://localhost:5000/api/nlp/save-qa', {
        qa: qa,
        user: userId,
        subject: file.name.replace(/\.[^/.]+$/, ""), // Use filename as subject
      });
      
      alert(saveResponse.data.message);
      onUploadSuccess(); // Refresh the main question list

    } catch (error) {
      console.error('An error occurred during the process:', error);
      const errorMessage = error.response?.data?.error || 'An unknown error occurred. Check the NLP server logs.';
      alert(`Error: ${errorMessage}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div>
      <h4>Upload PDF to Generate Questions</h4>
      <input type="file" accept=".pdf" onChange={handleFileChange} disabled={isProcessing} />
      <button onClick={handleUpload} disabled={!file || isProcessing}>
        {isProcessing ? 'Processing... Please Wait' : 'Generate Questions'}
      </button>

      {isProcessing && (
        <p style={{ marginTop: '20px', color: '#555' }}>
          Your PDF is being analyzed to create questions. This may take several minutes. Please do not close this window.
        </p>
      )}
    </div>
  );
}

export default PdfUploader;
