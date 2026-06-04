import React, { useState, useEffect, useCallback } from 'react'; // Import useCallback

// This is the AccordionItem component from before
function AccordionItem({ title, children, onDeleteSubject }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div style={{ marginBottom: '10px', border: '1px solid #ddd', borderRadius: '5px' }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '10px',
        background: '#f7f7f7',
        cursor: 'pointer',
      }} onClick={() => setIsOpen(!isOpen)}>
        <span style={{ fontWeight: 'bold' }}>{isOpen ? '−' : '+'} {title}</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDeleteSubject();
          }}
          style={{ background: 'none', border: 'none', color: 'red', cursor: 'pointer', fontSize: '14px' }}
        >
          Delete Set
        </button>
      </div>
      {isOpen && (
        <div style={{ padding: '15px' }}>
          {children}
        </div>
      )}
    </div>
  );
}

function QuestionList({ userId }) {
  const [questions, setQuestions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Wrap fetchAllQuestions in useCallback to stabilize it
  const fetchAllQuestions = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch(`http://localhost:5000/api/questions/user/${userId}/all`);
      if (!response.ok) throw new Error('Failed to fetch questions.');
      const data = await response.json();
      setQuestions(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [userId]); // It only needs to be recreated if userId changes

  useEffect(() => {
    if (userId) {
      fetchAllQuestions();
    }
    // Now the dependency array is correct and the warning is gone
  }, [userId, fetchAllQuestions]);

  const handleDeleteQuestion = async (questionId) => {
    if (window.confirm('Are you sure you want to delete this question?')) {
      try {
        const response = await fetch(`http://localhost:5000/api/questions/${questionId}`, {
          method: 'DELETE',
        });
        if (!response.ok) throw new Error('Failed to delete the question.');
        await fetchAllQuestions();
      } catch (err) {
        alert(err.message);
      }
    }
  };

  const handleDeleteSubject = async (subjectName) => {
    if (window.confirm(`Are you sure you want to delete all questions for the subject "${subjectName}"? This cannot be undone.`)) {
      try {
        const response = await fetch(`http://localhost:5000/api/questions/subject/${subjectName}/user/${userId}`, {
          method: 'DELETE',
        });
        if (!response.ok) throw new Error('Failed to delete the subject.');
        await fetchAllQuestions();
      } catch (err) {
        alert(err.message);
      }
    }
  };

  const groupedQuestions = questions.reduce((groups, question) => {
    const subject = question.subject || 'Uncategorized';
    if (!groups[subject]) {
      groups[subject] = [];
    }
    groups[subject].push(question);
    return groups;
  }, {});

  if (isLoading) return <p>Loading questions...</p>;
  if (error) return <p>Error: {error}</p>;

  return (
    <div>
      <h3>All My Questions</h3>
      {Object.keys(groupedQuestions).length === 0 ? (
        <p>You haven't generated any questions yet.</p>
      ) : (
        Object.keys(groupedQuestions).map((subject) => (
          <AccordionItem 
            key={subject} 
            title={`${subject} (${groupedQuestions[subject].length} questions)`}
            onDeleteSubject={() => handleDeleteSubject(subject)}
          >
            {groupedQuestions[subject].map((q) => (
              <div key={q._id} style={{ borderBottom: '1px solid #eee', marginBottom: '15px', paddingBottom: '15px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <p><strong>Question:</strong> {q.questionText}</p>
                  <button 
                    onClick={() => handleDeleteQuestion(q._id)} 
                    style={{ background: 'none', border: 'none', color: '#ff4d4d', cursor: 'pointer' }}
                  >
                    Delete
                  </button>
                </div>
                {/* THIS IS THE CORRECTED LINE */}
                <p style={{ color: '#555' }}><strong>Answer:</strong> {q.answerText}</p>
              </div>
            ))}
          </AccordionItem>
        ))
      )}
    </div>
  );
}

export default QuestionList;
