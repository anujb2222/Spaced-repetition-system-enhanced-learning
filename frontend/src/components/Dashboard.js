import React, { useState, useEffect } from 'react';
import PdfUploader from './PdfUploader';
import QuestionList from './QuestionList';

function Dashboard({ user, onLogout, onStartReview }) {
  const [stats, setStats] = useState({ totalQuestions: 0, dueQuestions: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [questionListKey, setQuestionListKey] = useState(0);

  useEffect(() => {
    // We move the fetchStats function directly inside the useEffect hook.
    // This resolves the dependency warning.
    const fetchStats = async () => {
      try {
        const response = await fetch(`http://localhost:5000/api/questions/user/${user._id}/stats`);
        const data = await response.json();
        setStats(data);
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
    // The dependency array is now correct because fetchStats is not an external dependency.
  }, [user._id, questionListKey]);

  const handleUploadSuccess = () => {
    console.log("Upload successful! Triggering a refresh of the question list and stats.");
    setQuestionListKey(prevKey => prevKey + 1);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Welcome, {user.username}!</h2>
        <button onClick={onLogout}>Logout</button>
      </div>

      <div style={{ display: 'flex', gap: '20px', margin: '20px 0' }}>
        <div style={{ border: '1px solid #eee', padding: '20px', borderRadius: '8px', textAlign: 'center' }}>
          <h3>{isLoading ? '...' : stats.totalQuestions}</h3>
          <p>Total Questions</p>
        </div>
        <div style={{ border: '1px solid #eee', padding: '20px', borderRadius: '8px', textAlign: 'center' }}>
          <h3>{isLoading ? '...' : stats.dueQuestions}</h3>
          <p>Questions Due for Review</p>
        </div>
      </div>
      
      {stats.dueQuestions > 0 && (
        <button 
            onClick={onStartReview} 
            style={{ padding: '10px 20px', fontSize: '16px', cursor: 'pointer', width: '100%', marginBottom: '20px' }}
        >
          Start Review Session ({stats.dueQuestions} questions)
        </button>
      )}

      <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px', marginBottom: '20px' }}>
        <PdfUploader userId={user._id} onUploadSuccess={handleUploadSuccess} />
      </div>

      <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
          <QuestionList userId={user._id} key={questionListKey} />
      </div>
    </div>
  );
}

export default Dashboard;
