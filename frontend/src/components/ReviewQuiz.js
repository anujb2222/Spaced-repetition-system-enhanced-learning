import React, { useState, useEffect, useCallback } from 'react';

// ========= HELPER & CHILD COMPONENTS =========

function AccordionItem({ title, children, onDelete, onRename }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(title.split('(')[0].trim());

  const handleRename = () => {
    if (editText.trim() && editText.trim() !== title.split('(')[0].trim()) {
      onRename(editText.trim());
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleRename();
    else if (e.key === 'Escape') {
      setIsEditing(false);
      setEditText(title.split('(')[0].trim());
    }
  };

  return (
    <div style={{ marginBottom: '10px', border: '1px solid #ddd', borderRadius: '5px', overflow: 'hidden' }}>
      <div 
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 15px', background: '#f7f7f7', cursor: 'pointer' }} 
        onClick={() => !isEditing && setIsOpen(!isOpen)}
      >
        {isEditing ? (
          <input 
            type="text" value={editText} onChange={(e) => setEditText(e.target.value)}
            onBlur={handleRename} onKeyDown={handleKeyDown} autoFocus
            onClick={(e) => e.stopPropagation()} style={{ flexGrow: 1, marginRight: '10px', padding: '5px' }}
          />
        ) : ( <span style={{ fontWeight: 'bold' }}>{isOpen ? '−' : '+'} {title}</span> )}
        <div>
          {onRename && !isEditing && (
            <button onClick={(e) => { e.stopPropagation(); setIsEditing(true); }} style={{ background: 'none', border: 'none', color: 'blue', cursor: 'pointer', fontSize: '14px', marginRight: '10px' }}>Rename</button>
          )}
          {onDelete && !isEditing && (
            <button onClick={(e) => { e.stopPropagation(); onDelete(); }} style={{ background: 'none', border: 'none', color: 'red', cursor: 'pointer', fontSize: '14px' }}>Delete</button>
          )}
        </div>
      </div>
      {isOpen && !isEditing && <div style={{ padding: '15px', borderTop: '1px solid #ddd' }}>{children}</div>}
    </div>
  );
}

function PdfUploader({ userId, onUploadSuccess, existingSubjects }) {
  const [file, setFile] = useState(null);
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState('');

  const handleFileChange = (e) => {
    const uploadedFile = e.target.files[0];
    if (uploadedFile) {
      setFile(uploadedFile);
      setTopic(uploadedFile.name.replace(/\.[^/.]+$/, ""));
      setMessage('');
    }
  };

  const handleUpload = async () => {
    if (!file || !subject.trim() || !topic.trim() || !userId) {
      setMessage('Error: Please select a file and fill in both Subject and Topic fields.');
      return;
    }
    setIsProcessing(true);
    setMessage('Processing PDF... This may take a few minutes.');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const nlpResponse = await fetch('http://localhost:5001/process-pdf', { method: 'POST', body: formData });
      const nlpData = await nlpResponse.json();
      if (!nlpResponse.ok) throw new Error(nlpData.error || 'NLP service failed.');
      const { qa } = nlpData;
      if (!qa || qa.trim() === '') throw new Error('No questions were generated.');
      setMessage('Saving questions to your collection...');
      const saveResponse = await fetch('http://localhost:5000/api/nlp/save-qa', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qa, user: userId, subject: subject.trim(), topic: topic.trim() }),
      });
      const saveData = await saveResponse.json();
      if (!saveResponse.ok) throw new Error(saveData.message || 'Failed to save questions.');
      setMessage(saveData.message);
      onUploadSuccess(); // Trigger refresh in Dashboard
      setFile(null);
      document.getElementById('file-input').value = ""; // Clear file input visually
      setSubject('');
      setTopic('');
    } catch (error) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div>
      <h4>Upload PDF to Generate Questions</h4>
      <div style={{ display: 'flex', gap: '15px', marginBottom: '15px' }}>
        <div style={{ flex: 1 }}>
          <label htmlFor="subject-input" style={{ display: 'block', marginBottom: '5px' }}>Subject (Main Folder):</label>
          <input id="subject-input" type="text" list="subjects-list" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g., History 101" disabled={isProcessing} style={{ padding: '8px', width: '100%' }} />
          <datalist id="subjects-list">
            {(existingSubjects || []).map(s => <option key={s} value={s} />)}
          </datalist>
        </div>
        <div style={{ flex: 1 }}>
            <label htmlFor="topic-input" style={{ display: 'block', marginBottom: '5px' }}>Topic (Subfolder):</label>
            <input id="topic-input" type="text" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g., Chapter 1 Notes" disabled={isProcessing} style={{ padding: '8px', width: '100%' }} />
        </div>
      </div>
      <input id="file-input" type="file" accept=".pdf" onChange={handleFileChange} disabled={isProcessing} />
      <button onClick={handleUpload} disabled={!file || !subject.trim() || !topic.trim() || isProcessing} style={{ marginLeft: '10px' }}>
        {isProcessing ? 'Processing...' : 'Generate Questions'}
      </button>
      {message && <p style={{ marginTop: '15px', color: message.startsWith('Error') ? 'red' : 'green' }}>{message}</p>}
    </div>
  );
}

function QuestionList({ userId, listKey, onUpdate, onStartSpecificReview }) {
  const [questions, setQuestions] = useState([]);
  const [dueCounts, setDueCounts] = useState({}); 
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAllQuestions = useCallback(async () => {
    setIsLoading(true); setError('');
    try {
      const response = await fetch(`http://localhost:5000/api/questions/user/${userId}/all`);
      if (!response.ok) throw new Error('Failed to fetch questions.');
      const data = await response.json();
      setQuestions(data);
      return data; 
    } catch (err) {
      setError(err.message);
      return []; 
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  const fetchDueCounts = useCallback(async (allQuestions) => {
    if (!userId || !allQuestions || allQuestions.length === 0) {
      setDueCounts({});
      return;
    }
    
    const subjects = [...new Set(allQuestions.map(q => q.subject || 'Uncategorized'))];
    const topics = allQuestions.reduce((acc, q) => {
        const subj = q.subject || 'Uncategorized';
        const top = q.topic || 'Unnamed Topic';
        if (!acc[subj]) acc[subj] = new Set();
        acc[subj].add(top);
        return acc;
    }, {});

    const counts = {};
    
    for (const subject of subjects) {
        try {
            const res = await fetch(`http://localhost:5000/api/questions/user/${userId}/subject/${encodeURIComponent(subject)}/due/count`);
            const data = await res.json();
            counts[`subject-${subject}`] = data.count || 0;
            
            if (topics[subject]) {
                for (const topic of topics[subject]) {
                   try {
                     const topicRes = await fetch(`http://localhost:5000/api/questions/user/${userId}/subject/${encodeURIComponent(subject)}/topic/${encodeURIComponent(topic)}/due/count`);
                     const topicData = await topicRes.json();
                     counts[`topic-${subject}-${topic}`] = topicData.count || 0;
                   } catch (topicErr) { console.error(`Error fetching count for topic ${topic}:`, topicErr); }
                }
            }
        } catch (err) { console.error(`Error fetching count for subject ${subject}:`, err); }
    }
    setDueCounts(counts);

  }, [userId]);

  useEffect(() => {
    if (userId) {
      fetchAllQuestions().then(allQuestions => {
        fetchDueCounts(allQuestions);
      });
    }
  }, [userId, fetchAllQuestions, fetchDueCounts, listKey]);

  const makeApiRequest = async (url, method, body = null, successMessage) => {
    try {
      const options = { method };
      if (body) {
        options.headers = { 'Content-Type': 'application/json' };
        options.body = JSON.stringify(body);
      }
      const response = await fetch(url, options);
      const resData = await response.json();
      if (!response.ok) throw new Error(resData.message || 'An API error occurred.');
      alert(successMessage || resData.message);
      onUpdate(); 
    } catch (err) { alert(`Error: ${err.message}`); }
  };

  const handleDeleteTopic = (subjectName, topicName) => {
    if (window.confirm(`Delete the topic "${topicName}" and all its questions?`)) {
      const url = `http://localhost:5000/api/questions/subject/${encodeURIComponent(subjectName)}/topic/${encodeURIComponent(topicName)}/user/${userId}`;
      makeApiRequest(url, 'DELETE', null, `Topic "${topicName}" deleted successfully.`);
    }
  };
  const handleDeleteSubject = (subjectName) => {
    if (window.confirm(`Delete the entire subject "${subjectName}" and all its questions? This cannot be undone.`)) {
      const url = `http://localhost:5000/api/questions/subject/${encodeURIComponent(subjectName)}/user/${userId}`;
      makeApiRequest(url, 'DELETE', null, `Subject "${subjectName}" deleted successfully.`);
    }
  };
  const handleRenameTopic = (subjectName, oldName, newName) => {
    const url = `http://localhost:5000/api/questions/subject/${encodeURIComponent(subjectName)}/topic/${encodeURIComponent(oldName)}/user/${userId}`;
    makeApiRequest(url, 'PUT', { newName }, `Topic renamed to "${newName}".`);
  };
  const handleRenameSubject = (oldName, newName) => {
    const url = `http://localhost:5000/api/questions/subject/${encodeURIComponent(oldName)}/user/${userId}`;
    makeApiRequest(url, 'PUT', { newName }, `Subject renamed to "${newName}".`);
  };

  const groupedQuestions = questions.reduce((acc, q) => {
    const subject = q.subject || 'Uncategorized';
    const topic = q.topic || 'Unnamed Topic'; 
    if (!acc[subject]) acc[subject] = {};
    if (!acc[subject][topic]) acc[subject][topic] = [];
    acc[subject][topic].push(q);
    return acc;
  }, {});

  if (isLoading) return <p>Loading questions...</p>;
  if (error) return <p>Error: {error}</p>;

  return (
    <div>
      <h3>All My Question Sets</h3>
      {Object.keys(groupedQuestions).length === 0 ? (
        <p>You haven't generated any questions yet. Upload a PDF to get started!</p>
      ) : (
        Object.keys(groupedQuestions).map((subject) => (
          <AccordionItem
            key={subject} title={`Subject: ${subject}`}
            onDelete={() => handleDeleteSubject(subject)}
            onRename={(newName) => handleRenameSubject(subject, newName)}
            onStartReview={() => onStartSpecificReview(subject, null)} 
            reviewCount={dueCounts[`subject-${subject}`] || 0}
          >
            {Object.keys(groupedQuestions[subject]).map((topic) => (
              <AccordionItem
                key={topic} title={`Topic: ${topic} (${groupedQuestions[subject][topic].length} questions)`}
                onDelete={() => handleDeleteTopic(subject, topic)}
                onRename={(newName) => handleRenameTopic(subject, topic, newName)}
                onStartReview={() => onStartSpecificReview(subject, topic)}
                reviewCount={dueCounts[`topic-${subject}-${topic}`] || 0}
              >
                {groupedQuestions[subject][topic].map((q) => (
                  <div key={q._id} style={{ borderBottom: '1px solid #eee', marginBottom: '15px', paddingBottom: '15px' }}>
                    <p><strong>Question:</strong> {q.questionText}</p>
                    <p style={{ color: '#555' }}><strong>Answer:</strong> {q.answerText}</p>
                  </div>
                ))}
              </AccordionItem>
            ))}
          </AccordionItem>
        ))
      )}
    </div>
  );
}

function Dashboard({ user, onLogout, onStartReview }) {
  const [stats, setStats] = useState({ totalQuestions: 0, dueQuestions: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [existingSubjects, setExistingSubjects] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      if (!user?._id) return;
      setIsLoading(true);
      try {
        const [statsRes, subjectsRes] = await Promise.all([
            fetch(`http://localhost:5000/api/questions/user/${user._id}/stats`),
            fetch(`http://localhost:5000/api/questions/user/${user._id}/subjects`)
        ]);
        if (!statsRes.ok || !subjectsRes.ok) throw new Error('Failed to fetch initial data.');
        const statsData = await statsRes.json();
        const subjectsData = await subjectsRes.json();
        setStats(statsData);
        setExistingSubjects(subjectsData);
      } catch (error) { console.error("Failed to fetch dashboard data:", error); } 
      finally { setIsLoading(false); }
    };
    fetchData();
  }, [user._id, refreshKey]);

  const handleContentUpdate = () => { setRefreshKey(prevKey => prevKey + 1); };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Welcome, {user.username}!</h2>
        <button onClick={onLogout}>Logout</button>
      </div>
      <div style={{ display: 'flex', gap: '20px', margin: '20px 0' }}>
        <div style={{ border: '1px solid #eee', padding: '20px', borderRadius: '8px', textAlign: 'center', flex: 1 }}>
          <h3>{isLoading ? '...' : stats.totalQuestions}</h3>
          <p>Total Questions</p>
        </div>
        <div style={{ border: '1px solid #eee', padding: '20px', borderRadius: '8px', textAlign: 'center', flex: 1 }}>
          <h3>{isLoading ? '...' : stats.dueQuestions}</h3>
          <p>Questions Due</p>
        </div>
      </div>
      {stats.dueQuestions > 0 && (
        <button 
            onClick={() => onStartReview()} 
            style={{ padding: '10px 20px', fontSize: '16px', cursor: 'pointer', width: '100%', marginBottom: '20px' }}>
          Start Review Session ({stats.dueQuestions} questions)
        </button>
      )}
      <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px', marginBottom: '20px' }}>
        <PdfUploader userId={user._id} onUploadSuccess={handleContentUpdate} existingSubjects={existingSubjects} />
      </div>
      <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
        <QuestionList 
            userId={user._id} 
            listKey={refreshKey} 
            onUpdate={handleContentUpdate} 
            onStartSpecificReview={onStartReview} 
        />
      </div>
    </div>
  );
}

function Register() { 
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const handleRegister = async (event) => {
    event.preventDefault();
    try {
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (response.ok) { setMessage('Registration successful! You can now log in.'); } 
      else { setMessage(`Registration failed: ${data.message}`); }
    } catch (error) { setMessage('An error occurred. Please try again.'); }
  };
  return (
    <div>
      <h2>Register</h2>
      <form onSubmit={handleRegister}>
        <div><label>Username:</label><input type="text" value={username} onChange={(e) => setUsername(e.target.value)} required /></div>
        <div><label>Password:</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
        <button type="submit">Register</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}

function Login({ onLoginSuccess }) { 
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const handleLogin = async (event) => {
    event.preventDefault();
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (response.ok) { onLoginSuccess(data); } 
      else { setMessage(`Login failed: ${data.message}`); }
    } catch (error) { setMessage('An error occurred. Please try again.'); }
  };
  return (
    <div>
      <h2>Login</h2>
      <form onSubmit={handleLogin}>
        <div><label>Username:</label><input type="text" value={username} onChange={(e) => setUsername(e.target.value)} required /></div>
        <div><label>Password:</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
        <button type="submit">Login</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}

// --- FINAL VERSION: ReviewQuiz with AI Explanation ---
function ReviewQuiz({ userId, onFinishReview, reviewContext }) {
  const [dueQuestions, setDueQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [explanation, setExplanation] = useState(''); 
  const [isExplainLoading, setIsExplainLoading] = useState(false); 

  // Fetch due questions (dynamically builds URL based on context)
  useEffect(() => {
    async function fetchDueQuestions() {
      if (!userId) return;
      setIsLoading(true); 
      setMessage(''); 
      setExplanation(''); 
      
      let apiUrl = `http://localhost:5000/api/questions/user/${userId}`;
      if (reviewContext?.subject && reviewContext?.topic) {
        apiUrl += `/subject/${encodeURIComponent(reviewContext.subject)}/topic/${encodeURIComponent(reviewContext.topic)}/due`;
      } else if (reviewContext?.subject) {
        apiUrl += `/subject/${encodeURIComponent(reviewContext.subject)}/due`;
      } else {
        apiUrl += '/due';
      }
      
      try {
        const response = await fetch(apiUrl);
        if (!response.ok) throw new Error(`Failed to fetch due questions (status: ${response.status}).`);
        const data = await response.json();
        setDueQuestions(data);
        setCurrentIndex(0); 
        setShowAnswer(false); 
        if (data.length === 0) {
          setMessage('No questions are currently due for this selection.');
        }
      } catch (error) { 
        setMessage(error.message); 
        console.error("Fetch error:", error);
      } 
      finally { setIsLoading(false); }
    }
    fetchDueQuestions();
  }, [userId, reviewContext]); 

  // Handle user's review score
  const handleReview = async (quality) => {
    if (currentIndex >= dueQuestions.length) return; // Prevent errors if questions array is empty
    const currentQuestion = dueQuestions[currentIndex];
    try {
      const response = await fetch(`http://localhost:5000/api/review/${currentQuestion._id}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quality }),
      });
      if (!response.ok) throw new Error('Failed to submit review.');
      
      // Move to the next question or finish
      if (currentIndex < dueQuestions.length - 1) {
        setCurrentIndex(currentIndex + 1);
        setShowAnswer(false); 
        setExplanation(''); 
        setMessage(''); 
      } else {
        setMessage('Congratulations! You have completed all your reviews for now.');
        setDueQuestions([]); // Empty array to show completion
      }
    } catch (error) { setMessage(error.message); }
  };

  // Handle AI Explanation Request
  const handleExplain = async (explainFurther = false) => {
    if (currentIndex >= dueQuestions.length) return; // Prevent errors
    const currentQuestion = dueQuestions[currentIndex];
    
    setIsExplainLoading(true);
    setExplanation(''); 
    setMessage(''); 

    try {
        const payload = {
            question: currentQuestion.questionText,
            answer: currentQuestion.answerText,
            previous_explanation: explainFurther ? explanation : null
        };
        const response = await fetch(`http://localhost:5001/explain`, { // Use Flask port 5001
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || 'Failed to get explanation from AI service.');
        }
        setExplanation(data.explanation);

    } catch (error) {
        setMessage(`Explanation Error: ${error.message}`);
        console.error("Explanation fetch error:", error);
    } finally {
        setIsExplainLoading(false);
    }
  };


  if (isLoading) return <p>Loading your review session...</p>;
  
  // Adjusted completion/no questions message
  if (dueQuestions.length === 0 || currentIndex >= dueQuestions.length) {
    return (
      <div>
        <p>{message || 'No questions are currently due for this selection.'}</p>
        <button onClick={onFinishReview}>Back to Dashboard</button>
      </div>
    );
  }

  const currentQuestion = dueQuestions[currentIndex];
  
  let reviewTitle = "Review Session";
  if (reviewContext?.subject && reviewContext?.topic) {
      reviewTitle = `Reviewing Topic: ${reviewContext.topic} (Subject: ${reviewContext.subject})`;
  } else if (reviewContext?.subject) {
      reviewTitle = `Reviewing Subject: ${reviewContext.subject}`;
  }

  return (
    <div>
      <h2>{reviewTitle} ({currentIndex + 1} / {dueQuestions.length})</h2>
      <div key={currentQuestion._id} style={{ border: '1px solid #eee', padding: '15px', borderRadius: '5px' }}>
        <p style={{ marginTop: 0 }}><strong>Question:</strong> {currentQuestion.questionText}</p>
        
        {!showAnswer && (<button onClick={() => setShowAnswer(true)}>Show Answer</button>)}
        
        {showAnswer && (
          <div>
            <p style={{ borderTop: '1px dashed #ccc', paddingTop: '10px' }}>
                <strong>Answer:</strong> {currentQuestion.answerText}
            </p>
            
            {/* --- Explanation Section --- */}
            <div style={{ marginTop: '15px', marginBottom: '15px' }}>
                <button onClick={() => handleExplain(false)} disabled={isExplainLoading}>
                    {isExplainLoading && !explanation ? 'Getting Explanation...' : 'Explain using AI'}
                </button>
                {explanation && (
                    <button onClick={() => handleExplain(true)} disabled={isExplainLoading} style={{ marginLeft: '10px' }}>
                        {isExplainLoading ? 'Getting More Details...' : 'Explain Further'}
                    </button>
                )}
            </div>
            
            {/* Display Explanation or Loading/Error */}
            {isExplainLoading && <p><i>Generating explanation...</i></p>}
            {message && !isExplainLoading && <p style={{ color: 'red' }}>{message}</p>} 
            {explanation && !isExplainLoading && (
                <div style={{ background: '#f0f0f0', padding: '10px', borderRadius: '4px', marginTop: '10px', whiteSpace: 'pre-wrap' }}>
                    <strong>AI Explanation:</strong>
                    <p style={{ marginTop: '5px' }}>{explanation}</p>
                </div>
            )}
            {/* --- End Explanation Section --- */}

            {/* Rating Buttons */}
            <div style={{ marginTop: '20px', borderTop: '1px solid #ccc', paddingTop: '15px' }}>
                <p>How well did you remember this?</p>
                <button onClick={() => handleReview(5)}>Perfect</button>
                <button onClick={() => handleReview(4)} style={{ marginLeft: '5px' }}>Good</button>
                <button onClick={() => handleReview(2)} style={{ marginLeft: '5px' }}>Incorrect</button>
                <button onClick={() => handleReview(0)} style={{ marginLeft: '5px' }}>Forgot</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ========= MAIN APP COMPONENT =========
function App() { 
  const [user, setUser] = useState(null);
  const [currentView, setCurrentView] = useState('login');
  const [reviewContext, setReviewContext] = useState(null); 

  useEffect(() => {
    const storedUser = localStorage.getItem('loggedInUser');
    if (storedUser) {
      const userObject = JSON.parse(storedUser);
      setUser(userObject);
      setCurrentView('dashboard');
    }
  }, []);

  const handleLoginSuccess = (loggedInUser) => {
    setUser(loggedInUser);
    localStorage.setItem('loggedInUser', JSON.stringify(loggedInUser));
    setCurrentView('dashboard');
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('loggedInUser');
    setCurrentView('login');
    setReviewContext(null); 
  };

  const startReviewSession = (subject = null, topic = null) => {
    setReviewContext(subject ? { subject, topic } : null); 
    setCurrentView('review');
  };

  const finishReviewSession = () => {
    setCurrentView('dashboard');
    setReviewContext(null); 
  };

  const renderLoginAndRegister = () => (
    <div style={{ display: 'flex', justifyContent: 'space-around', gap: '20px' }}>
      <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px', width: '45%' }}>
        <Register />
      </div>
      <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px', width: '45%' }}>
        <Login onLoginSuccess={handleLoginSuccess} />
      </div>
    </div>
  );

  const renderView = () => {
    if (user) {
      switch (currentView) {
        case 'review':
          return (
            <div>
              <button onClick={finishReviewSession} style={{ marginBottom: '20px' }}>
                ← Back to Dashboard
              </button>
              <ReviewQuiz userId={user._id} onFinishReview={finishReviewSession} reviewContext={reviewContext} />
            </div>
          );
        case 'dashboard':
        default:
          return <Dashboard user={user} onLogout={handleLogout} onStartReview={startReviewSession} />;
      }
    }
    return renderLoginAndRegister();
  };

  return (
    <div style={{ maxWidth: '900px', margin: '20px auto', fontFamily: 'sans-serif', padding: '0 20px' }}>
      <h1>Spaced Repetition Study Tool</h1>
      {renderView()}
    </div>
  );
}

export default App;