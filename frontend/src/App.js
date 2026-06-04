import React, { useState, useEffect, useCallback } from 'react';
// Import Recharts components
import { 
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
    PieChart, Pie, Cell, Sector 
} from 'recharts';

// ========= CONSTANTS =========
const FLASK_BASE_URL = "http://localhost:5001"; // Base URL for Python/Flask server
const NODE_BASE_URL = "http://localhost:5000";  // Base URL for Node.js server

// ========= REUSABLE STYLED COMPONENTS (UI UPDATED) =========

function Button({ onClick, children, className = '', disabled = false, variant = 'primary', type = 'button' }) {
    const baseStyle = 'inline-flex justify-center items-center px-4 py-2 border rounded-lg shadow-sm text-sm font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all transform hover:scale-[1.02]';
    // --- UPDATED 'primary', 'secondary', and 'ghost' variants for dark mode ---
    const variants = {
        primary: 'border-transparent text-white bg-gradient-to-r from-[#090979] to-[#00D4FF] hover:from-[#090979] hover:to-[#00bfff] focus:ring-[#00D4FF]',
        secondary: 'border-slate-600 text-slate-100 bg-slate-700 hover:bg-slate-600 focus:ring-[#00D4FF]',
        danger: 'border-transparent text-white bg-red-600 hover:bg-red-700 focus:ring-red-500',
        success: 'border-transparent text-white bg-green-600 hover:bg-green-700 focus:ring-green-500',
        ghost: 'border-transparent text-[#00D4FF] hover:bg-[#00D4FF]/20 hover:text-[#00D4FF] focus:ring-[#00D4FF]',
    };
    const disabledStyle = 'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:from-[#090979] disabled:hover:to-[#00D4FF]';
    return ( <button type={type} onClick={onClick} disabled={disabled} className={`${baseStyle} ${variants[variant] || variants.primary} ${disabledStyle} ${className}`} > {children} </button> );
}

function Input({ id, type = 'text', value, onChange, placeholder = '', required = false, list = null, disabled = false, className = '', ...rest }) {
    // --- UPDATED for dark mode ---
    return ( <input id={id} name={id} type={type} list={list} required={required} value={value} onChange={onChange} placeholder={placeholder} disabled={disabled} className={`block w-full px-3 py-2 border border-slate-600 bg-slate-700 text-slate-100 rounded-lg shadow-sm placeholder-slate-400 focus:outline-none focus:ring-[#00D4FF] focus:border-[#00D4FF] sm:text-sm disabled:bg-slate-800 ${className}`} {...rest} /> );
}

// --- UPDATED default padding to p-8 ---
function Card({ children, className = '', padding = 'p-8' }) {
    // --- UPDATED for dark mode ---
    return ( <div className={`bg-slate-800 shadow-xl rounded-2xl overflow-hidden ${className}`}> <div className={padding}> {children} </div> </div> );
}

function Label({ htmlFor, children, className = '' }) {
    // --- UPDATED for dark mode ---
    return ( <label htmlFor={htmlFor} className={`block text-sm font-medium text-slate-300 ${className}`}> {children} </label> );
}

// ========= NEW NAVBAR COMPONENT (UI UPDATED) =========
function Navbar({ user, currentView, onDashboardClick, onViewStatsClick, onViewAdminClick, onLogoutClick }) {
    return (
        // --- UPDATED for dark mode ---
        <nav className="bg-slate-900 shadow-lg w-full sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-16">
                    {/* Left side: Title/Brand */}
                    <div className="flex-shrink-0 flex items-center">
                        <span 
                            // --- UPDATED gradient for high contrast ---
                            className="text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-[#00D4FF] to-[#d946ef] cursor-pointer"
                            onClick={onDashboardClick}
                        >
                            Spaced Repetition Study Tool
                        </span>
                    </div>
                    
                    {/* Right side: Nav Buttons */}
                    <div className="hidden sm:flex items-center space-x-3">
                        {user.role === 'admin' && currentView !== 'admin' && (
                            <Button onClick={onViewAdminClick} variant="ghost">Admin Panel</Button>
                        )}
                        {currentView !== 'dashboard' && (
                            <Button onClick={onDashboardClick} variant="ghost">Dashboard</Button>
                        )}
                        {currentView !== 'statistics' && (
                            <Button onClick={onViewStatsClick} variant="ghost">Statistics</Button>
                        )}
                        <Button onClick={onLogoutClick} variant="danger">Logout</Button>
                    </div>
                </div>
            </div>
        </nav>
    );
}

// ========= APPLICATION COMPONENTS (UI UPDATED) =========

function AccordionItem({ title, children, onDelete, onRename, onStartReview, reviewCount, isProcessing }) {
    const [isOpen, setIsOpen] = useState(false); const [isEditing, setIsEditing] = useState(false); const baseTitle = title.replace(/\s*\(\d+\s*questions?\)$|\s*\(Due:\s*\d+\)$/i, ''); const [editText, setEditText] = useState(baseTitle);
    useEffect(() => { setEditText(baseTitle); }, [title, baseTitle]);
    const handleRename = () => { if (editText.trim() && editText.trim() !== baseTitle) { onRename(editText.trim()); } setIsEditing(false); };
    const handleKeyDown = (e) => { if (e.key === 'Enter') handleRename(); else if (e.key === 'Escape') { setIsEditing(false); setEditText(baseTitle); } };
    return (
        // --- UPDATED for dark mode ---
        <div className="bg-slate-800 shadow-md rounded-lg overflow-hidden mb-3">
            <div className={`p-4 bg-slate-700 border-b border-slate-600 flex justify-between items-center ${isProcessing ? 'cursor-not-allowed opacity-70' : 'cursor-pointer hover:bg-slate-600'}`} onClick={() => !isEditing && !isProcessing && setIsOpen(!isOpen)} >
                {isEditing ? ( <Input id="rename-input" value={editText} onChange={(e) => setEditText(e.target.value)} onBlur={handleRename} onKeyDown={handleKeyDown} autoFocus onClick={(e) => e.stopPropagation()} className="text-lg" disabled={isProcessing} /> ) : ( <span className="text-lg font-bold text-white"> {isOpen ? <span className="mr-2">−</span> : <span className="mr-2">+</span>} {title} {reviewCount > 0 && <span className="ml-3 text-sm font-medium text-green-700 bg-green-100 px-2.5 py-0.5 rounded-full">Due: {reviewCount}</span>} </span> )}
                <div className="flex-shrink-0 ml-4 space-x-2">
                    {reviewCount > 0 && onStartReview && !isEditing && ( <Button variant="success" className="text-sm py-1 px-3" onClick={(e) => { e.stopPropagation(); onStartReview(); }} disabled={isProcessing}> Review </Button> )}
                    {onRename && !isEditing && ( <Button variant="ghost" className="text-sm py-1 px-3" onClick={(e) => { e.stopPropagation(); setIsEditing(true); }} disabled={isProcessing}> Rename </Button> )}
                    {onDelete && !isEditing && ( <Button variant="ghost" className="text-sm py-1 px-3 text-red-500 hover:text-red-700 hover:bg-red-900/50" onClick={(e) => { e.stopPropagation(); onDelete(); }} disabled={isProcessing}> Delete </Button> )}
                </div>
            </div>
            {isOpen && !isEditing && <div className="p-6 bg-slate-800 space-y-4">{children}</div>}
        </div>
    );
}

function PdfUploader({ onProcessPdf, existingSubjects, isProcessing, processingMessage }) {
    const [file, setFile] = useState(null); const [subject, setSubject] = useState(''); const [topic, setTopic] = useState(''); const [localError, setLocalError] = useState('');
    const handleFileChange = (e) => { const uploadedFile = e.target.files[0]; if (uploadedFile) { setFile(uploadedFile); setTopic(uploadedFile.name.replace(/\.[^/.]+$/, "")); setLocalError(''); } };
    const handleSubmit = () => { if (!file || !subject.trim() || !topic.trim()) { setLocalError('Error: Please select a file and fill in both Subject and Topic fields.'); return; } setLocalError(''); onProcessPdf({ file, subject, topic }); setFile(null); if(document.getElementById('file-input')) {document.getElementById('file-input').value = "";} setSubject(''); setTopic(''); };
    const displayMessage = processingMessage || localError;
    return (
        <div>
            <h3 className="text-2xl font-semibold mb-6 text-white">Upload New Study Set</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div> <Label htmlFor="subject-input" className="mb-1">Subject (Main Folder)</Label> <Input id="subject-input" list="subjects-list" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g., Biology 101" disabled={isProcessing} /> <datalist id="subjects-list"> {(existingSubjects || []).map(s => <option key={s} value={s} />)} </datalist> </div>
                <div> <Label htmlFor="topic-input" className="mb-1">Topic (Subfolder)</Label> <Input id="topic-input" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g., Chapter 1: Cell Structure" disabled={isProcessing} /> </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center sm:space-x-4">
                {/* --- UPDATED file input for dark mode --- */}
                <Input id="file-input" type="file" accept=".pdf" onChange={handleFileChange} disabled={isProcessing} className="block w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[#00D4FF] file:text-[#090979] hover:file:bg-[#00bfff] cursor-pointer mb-3 sm:mb-0"/>
                <Button onClick={handleSubmit} disabled={!file || !subject.trim() || !topic.trim() || isProcessing} className="w-full sm:w-auto flex-shrink-0"> {isProcessing ? 'Processing...' : 'Upload & Generate'} </Button>
            </div>
            {displayMessage && <p className={`mt-4 text-sm ${displayMessage.startsWith('Error') ? 'text-red-500' : 'text-green-500'}`}>{displayMessage}</p>}
        </div>
    );
}

function QuestionList({ userId, listKey, onUpdate, onStartSpecificReview, isProcessing }) {
    const [questions, setQuestions] = useState([]); const [dueCounts, setDueCounts] = useState({}); const [isLoading, setIsLoading] = useState(true); const [error, setError] = useState('');
    const fetchAllQuestions = useCallback(async () => { setIsLoading(true); setError(''); try { const response = await fetch(`${NODE_BASE_URL}/api/questions/user/${userId}/all`); if (!response.ok) throw new Error('Failed to fetch questions.'); const data = await response.json(); setQuestions(data); return data; } catch (err) { setError(err.message); return []; } finally { setIsLoading(false); } }, [userId]);
    const fetchDueCounts = useCallback(async (allQuestions) => { if (!userId || !allQuestions || allQuestions.length === 0) { setDueCounts({}); return; } const subjects = [...new Set(allQuestions.map(q => q.subject || 'Uncategorized'))]; const topics = allQuestions.reduce((acc, q) => { const subj = q.subject || 'Uncategorized'; const top = q.topic || 'Unnamed Topic'; if (!acc[subj]) acc[subj] = new Set(); acc[subj].add(top); return acc; }, {}); const counts = {}; const fetchPromises = []; for (const subject of subjects) { fetchPromises.push( fetch(`${NODE_BASE_URL}/api/questions/user/${userId}/subject/${encodeURIComponent(subject)}/due/count`).then(res => res.ok ? res.json() : { count: 0 }).then(data => { counts[`subject-${subject}`] = data.count || 0; }).catch(err => console.error(`Error fetching count for subject ${subject}:`, err)) ); if (topics[subject]) { for (const topic of topics[subject]) { fetchPromises.push( fetch(`${NODE_BASE_URL}/api/questions/user/${userId}/subject/${encodeURIComponent(subject)}/topic/${encodeURIComponent(topic)}/due/count`).then(res => res.ok ? res.json() : { count: 0 }).then(topicData => { counts[`topic-${subject}-${topic}`] = topicData.count || 0; }).catch(topicErr => console.error(`Error fetching count for topic ${topic}:`, topicErr)) ); } } } await Promise.all(fetchPromises); setDueCounts(counts); }, [userId]);
    useEffect(() => { if (userId) { fetchAllQuestions().then(allQuestions => { if (allQuestions && allQuestions.length > 0) { fetchDueCounts(allQuestions); } else { setDueCounts({}); } }); } }, [userId, fetchAllQuestions, fetchDueCounts, listKey]);
    const makeApiRequest = async (url, method, body = null, successMessage) => { if (isProcessing) return; try { const options = { method }; if (body) { options.headers = { 'Content-Type': 'application/json' }; options.body = JSON.stringify(body); } const response = await fetch(url, options); const resData = await response.json(); if (!response.ok) throw new Error(resData.message || 'An API error occurred.'); alert(successMessage || resData.message); onUpdate(); } catch (err) { alert(`Error: ${err.message}`); } };
    const handleDeleteTopic = (subjectName, topicName) => { if (window.confirm(`Delete the topic "${topicName}" and all its questions?`)) { const url = `${NODE_BASE_URL}/api/questions/subject/${encodeURIComponent(subjectName)}/topic/${encodeURIComponent(topicName)}/user/${userId}`; makeApiRequest(url, 'DELETE', null, `Topic "${topicName}" deleted successfully.`); } };
    const handleDeleteSubject = (subjectName) => { if (window.confirm(`Delete the entire subject "${subjectName}" and all its questions? This cannot be undone.`)) { const url = `${NODE_BASE_URL}/api/questions/subject/${encodeURIComponent(subjectName)}/user/${userId}`; makeApiRequest(url, 'DELETE', null, `Subject "${subjectName}" deleted successfully.`); } };
    const handleRenameTopic = (subjectName, oldName, newName) => { const url = `${NODE_BASE_URL}/api/questions/subject/${encodeURIComponent(subjectName)}/topic/${encodeURIComponent(oldName)}/user/${userId}`; makeApiRequest(url, 'PUT', { newName }, `Topic renamed to "${newName}".`); };
    const handleRenameSubject = (oldName, newName) => { const url = `${NODE_BASE_URL}/api/questions/subject/${encodeURIComponent(oldName)}/user/${userId}`; makeApiRequest(url, 'PUT', { newName }, `Subject renamed to "${newName}".`); };
    const handleDeleteQuestion = (questionId) => { if (window.confirm(`Are you sure you want to delete this specific question?`)) { const url = `${NODE_BASE_URL}/api/questions/${questionId}`; makeApiRequest(url, 'DELETE', null, `Question deleted successfully.`); } };
    const groupedQuestions = questions.reduce((acc, q) => { const subject = q.subject || 'Uncategorized'; const topic = q.topic || 'Unnamed Topic'; if (!acc[subject]) acc[subject] = {}; if (!acc[subject][topic]) acc[subject][topic] = []; acc[subject][topic].push(q); return acc; }, {});
    if (isLoading) return <p className="text-center text-slate-400 py-10">Loading questions...</p>; if (error) return <p className="text-center text-red-500 py-10">Error: {error}</p>;
    return (
        <div>
            <h3 className="text-2xl font-semibold mb-6 text-white">All My Study Sets</h3>
            {Object.keys(groupedQuestions).length === 0 ? (
                <Card padding="p-10"> <p className="text-center text-slate-400">You haven't generated any questions yet. Upload a PDF to get started!</p> </Card>
            ) : (
                Object.keys(groupedQuestions).map((subject) => {
                    const subjectReviewCount = dueCounts[`subject-${subject}`] || 0;
                    return (
                        <AccordionItem key={subject} title={`Subject: ${subject}`} onDelete={() => handleDeleteSubject(subject)} onRename={(newName) => handleRenameSubject(subject, newName)} onStartReview={() => onStartSpecificReview(subject, null)} reviewCount={subjectReviewCount} isProcessing={isProcessing} >
                            {Object.keys(groupedQuestions[subject]).map((topic) => {
                                const topicReviewCount = dueCounts[`topic-${subject}-${topic}`] || 0;
                                const topicTotalCount = groupedQuestions[subject][topic].length;
                                return (
                                    <AccordionItem key={topic} title={`Topic: ${topic} (${topicTotalCount} questions)`} onDelete={() => handleDeleteTopic(subject, topic)} onRename={(newName) => handleRenameTopic(subject, topic, newName)} onStartReview={() => onStartSpecificReview(subject, topic)} reviewCount={topicReviewCount} isProcessing={isProcessing} >
                                        <div className="space-y-5">
                                            {groupedQuestions[subject][topic].map((q) => (
                                                <div key={q._id} className="border-b border-slate-600 pb-5 last:border-b-0 last:pb-0">
                                                    <div className="flex justify-between items-start">
                                                        <div className="flex-grow pr-4">
                                                            {q.isImproper && ( <span className="inline-block bg-red-100 text-red-800 text-xs font-medium px-2.5 py-0.5 rounded-full mb-2">Flagged as Improper</span> )}
                                                            
                                                            {/* --- DIAGRAM RENDERING - UNCHANGED --- */}
                                                            {q.questionType === 'image' && q.imageUrl && ( 
                                                                <img 
                                                                    src={`${FLASK_BASE_URL}${q.imageUrl}`} 
                                                                    alt="Diagram" 
                                                                    className="max-w-md max-h-80 mb-3 rounded-lg border border-slate-300 shadow-sm" 
                                                                /> 
                                                            )}
                                                            {/* --- END DIAGRAM RENDERING --- */}
                                                            
                                                            <p className="text-base font-semibold text-slate-100">Question:</p> <p className="text-base text-slate-300 mb-2">{q.questionText}</p>
                                                            <p className="text-base font-semibold text-slate-100">Answer:</p> <p className="text-base text-slate-300">{q.answerText}</p>
                                                        </div>
                                                        <div className="flex-shrink-0">
                                                            <Button variant="ghost" className="text-sm py-1 px-2 text-red-500 hover:text-red-700 hover:bg-red-900/50" onClick={() => handleDeleteQuestion(q._id)} disabled={isProcessing}>
                                                                Delete
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </AccordionItem>
                                );
                            })}
                        </AccordionItem>
                    );
                })
            )}
        </div>
    );
}

// --- UPDATED Dashboard (UI Updated) ---
function Dashboard({ user, onStartReview, isProcessing, processingMessage, onProcessPdf, onUpdate, listKey, existingSubjects }) {
    const [stats, setStats] = useState({ totalQuestions: 0, dueQuestions: 0 }); const [isLoading, setIsLoading] = useState(true);
    useEffect(() => { const fetchStats = async () => { if (!user?._id) return; setIsLoading(true); try { const statsRes = await fetch(`${NODE_BASE_URL}/api/questions/user/${user._id}/stats`); if (!statsRes.ok) throw new Error('Failed to fetch stats.'); const statsData = await statsRes.json(); setStats(statsData); } catch (error) { console.error("Failed to fetch dashboard stats:", error); } finally { setIsLoading(false); } }; fetchStats(); }, [user._id, listKey]);
    return (
        <div>
            <header className="mb-8 pb-4 border-b border-slate-600">
                <h2 className="text-4xl font-extrabold text-white">Welcome, {user.username}!</h2>
            </header>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {/* --- UPDATED 'Total Questions' to new accent color --- */}
                <Card className="text-center p-10"> {isLoading ? <div className="text-5xl font-extrabold text-slate-600 animate-pulse">...</div> : <div className="text-6xl font-extrabold text-[#00D4FF]">{stats.totalQuestions}</div>} <p className="text-xl font-medium text-slate-300 mt-2">Total Questions</p> </Card>
                <Card className="text-center p-10"> {isLoading ? <div className="text-5xl font-extrabold text-slate-600 animate-pulse">...</div> : <div className="text-6xl font-extrabold text-green-500">{stats.dueQuestions}</div>} <p className="text-xl font-medium text-slate-300 mt-2">Questions Due</p> </Card>
            </div>
            
            {stats.dueQuestions > 0 && ( <Button onClick={() => onStartReview()} variant="success" className="w-full text-xl py-4 mb-8 font-bold justify-center" disabled={isProcessing}> Start Review Session ({stats.dueQuestions} questions) </Button> )}
            <Card className="p-8 mb-8"> <PdfUploader userId={user._id} existingSubjects={existingSubjects} onProcessPdf={onProcessPdf} isProcessing={isProcessing} processingMessage={processingMessage} /> </Card>
            <Card className="p-8"> <QuestionList userId={user._id} listKey={listKey} onUpdate={onUpdate} onStartSpecificReview={onStartReview} isProcessing={isProcessing} /> </Card>
        </div>
    );
}

// --- UPDATED Register (UI Updated) ---
function Register({ onSwitchToLogin, onSwitchToAdminRegister }) {
    const [username, setUsername] = useState(''); const [password, setPassword] = useState(''); const [message, setMessage] = useState(''); const [isLoading, setIsLoading] = useState(false);
    const handleRegister = async (event) => { event.preventDefault(); setIsLoading(true); setMessage(''); try { const response = await fetch(`${NODE_BASE_URL}/api/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }), }); const data = await response.json(); if (response.ok) { setMessage('Registration successful! Please log in.'); setTimeout(() => { onSwitchToLogin(); }, 2000); } else { setMessage(`Registration failed: ${data.message}`); } } catch (error) { setMessage('An error occurred. Please try again.'); } finally { setIsLoading(false); } };
    return (
        // --- UPDATED background to dark gradient ---
        <div className="min-h-screen bg-gradient-to-b from-[#020024] to-[#090979] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                {/* --- UPDATED text colors for dark mode --- */}
                <h1 className="text-center text-3xl font-bold text-[#00D4FF]">Spaced Repetition Tool</h1>
                <h2 className="mt-6 text-center text-4xl font-extrabold text-white">Create Student Account</h2>
            </div>
            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <Card className="py-10 px-6 sm:px-10" padding="">
                    <form className="space-y-6" onSubmit={handleRegister}>
                        <div><Label htmlFor="username">Username</Label><div className="mt-1"><Input id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" /></div></div>
                        <div><Label htmlFor="password">Password</Label><div className="mt-1"><Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" /></div></div>
                        <div><Button type="submit" disabled={isLoading} className="w-full justify-center text-base py-3">{isLoading ? 'Registering...' : 'Register'}</Button></div>
                    </form>
                    {message && <p className={`mt-5 text-center text-sm ${message.startsWith('Registration failed') ? 'text-red-500' : 'text-green-500'}`}>{message}</p>}
                    {/* --- UPDATED divider for dark mode --- */}
                    <div className="mt-6"><div className="relative"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-600" /></div><div className="relative flex justify-center text-sm"><span className="px-2 bg-slate-800 text-slate-400">Already have an account?</span></div></div>
                        <div className="mt-6"><Button onClick={onSwitchToLogin} variant="secondary" className="w-full justify-center text-base py-3">Sign in</Button></div>
                    </div>
                    <div className="mt-4 text-center text-sm">
                         {/* --- UPDATED link for dark mode --- */}
                        <button onClick={onSwitchToAdminRegister} className="font-medium text-[#00D4FF] hover:text-[#00bfff]">
                            Create an Admin account
                        </button>
                    </div>
                </Card>
            </div>
        </div>
    );
}

// --- UPDATED AdminRegister (UI Updated) ---
function AdminRegister({ onSwitchToLogin }) {
    const [username, setUsername] = useState(''); const [password, setPassword] = useState(''); const [secretKey, setSecretKey] = useState(''); const [message, setMessage] = useState(''); const [isLoading, setIsLoading] = useState(false);
    const handleRegister = async (event) => {
        event.preventDefault(); setIsLoading(true); setMessage('');
        try {
            const response = await fetch(`${NODE_BASE_URL}/api/auth/register-admin`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password, secretKey }), });
            const data = await response.json();
            if (response.ok) {
                setMessage('Admin registration successful! Please log in.');
                setTimeout(() => { onSwitchToLogin(); }, 2000);
            } else {
                setMessage(`Registration failed: ${data.message}`);
            }
        } catch (error) {
            setMessage('An error occurred. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };
    return (
        // --- UPDATED background to dark gradient ---
        <div className="min-h-screen bg-gradient-to-b from-[#020024] to-[#090979] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                 {/* --- UPDATED text colors for dark mode --- */}
                <h1 className="text-center text-3xl font-bold text-[#00D4FF]">Spaced Repetition Tool</h1>
                <h2 className="mt-6 text-center text-4xl font-extrabold text-white">Create Admin Account</h2>
            </div>
            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <Card className="py-10 px-6 sm:px-10" padding="">
                    <form className="space-y-6" onSubmit={handleRegister}>
                        <div><Label htmlFor="username">Username</Label><div className="mt-1"><Input id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" /></div></div>
                        <div><Label htmlFor="password">Password</Label><div className="mt-1"><Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" /></div></div>
                        <div><Label htmlFor="secretKey">Admin Secret Key</Label><div className="mt-1"><Input id="secretKey" type="password" value={secretKey} onChange={(e) => setSecretKey(e.target.value)} required /></div></div>
                        <div><Button type="submit" disabled={isLoading} className="w-full justify-center text-base py-3">{isLoading ? 'Registering Admin...' : 'Register Admin'}</Button></div>
                    </form>
                    {message && <p className={`mt-5 text-center text-sm ${message.startsWith('Registration failed') ? 'text-red-500' : 'text-green-500'}`}>{message}</p>}
                    <div className="mt-6 text-center text-sm">
                         {/* --- UPDATED link for dark mode --- */}
                        <button onClick={onSwitchToLogin} className="font-medium text-[#00D4FF] hover:text-[#00bfff]">
                            Back to Sign in
                        </button>
                    </div>
                </Card>
            </div>
        </div>
    );
}

// --- UPDATED Login (UI Updated) ---
function Login({ onLoginSuccess, onSwitchToRegister, onSwitchToAdminRegister }) {
    const [username, setUsername] = useState(''); const [password, setPassword] = useState(''); const [message, setMessage] = useState(''); const [isLoading, setIsLoading] = useState(false);
    const handleLogin = async (event) => { event.preventDefault(); setIsLoading(true); setMessage(''); try { const response = await fetch(`${NODE_BASE_URL}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }), }); const data = await response.json(); if (response.ok) { onLoginSuccess(data); } else { setMessage(`Login failed: ${data.message}`); } } catch (error) { setMessage('An error occurred. Please try again.'); } finally { setIsLoading(false); } };
    return (
        // --- UPDATED background to dark gradient ---
        <div className="min-h-screen bg-gradient-to-b from-[#020024] to-[#090979] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                 {/* --- UPDATED text colors for dark mode --- */}
                <h1 className="text-center text-3xl font-bold text-[#00D4FF]">Spaced Repetition Tool</h1>
                <h2 className="mt-6 text-center text-4xl font-extrabold text-white">Sign in to your account</h2>
            </div>
            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <Card className="py-10 px-6 sm:px-10" padding="">
                    <form className="space-y-6" onSubmit={handleLogin}>
                        <div><Label htmlFor="username">Username</Label><div className="mt-1"><Input id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" /></div></div>
                        <div><Label htmlFor="password">Password</Label><div className="mt-1"><Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" /></div></div>
                        <div><Button type="submit" disabled={isLoading} className="w-full justify-center text-base py-3">{isLoading ? 'Signing in...' : 'Sign in'}</Button></div>
                    </form>
                    {message && <p className="mt-5 text-center text-sm text-red-500">{message}</p>}
                    {/* --- UPDATED divider for dark mode --- */}
                    <div className="mt-6"><div className="relative"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-600" /></div><div className="relative flex justify-center text-sm"><span className="px-2 bg-slate-800 text-slate-400">New here?</span></div></div>
                        <div className="mt-6"><Button onClick={onSwitchToRegister} variant="secondary" className="w-full justify-center text-base py-3">Create Student Account</Button></div>
                    </div>
                    <div className="mt-4 text-center text-sm">
                         {/* --- UPDATED link for dark mode --- */}
                        <button onClick={onSwitchToAdminRegister} className="font-medium text-[#00D4FF] hover:text-[#00bfff]">
                            Create an Admin account
                        </button>
                    </div>
                </Card>
            </div>
        </div>
    );
}

// --- UPDATED ReviewQuiz (UI Updated) ---
function ReviewQuiz({ userId, onFinishReview, reviewContext, isProcessing }) {
    const [dueQuestions, setDueQuestions] = useState([]); const [currentIndex, setCurrentIndex] = useState(0); const [showAnswer, setShowAnswer] = useState(false); const [isLoading, setIsLoading] = useState(true); const [message, setMessage] = useState(''); const [explanation, setExplanation] = useState(''); const [isExplainLoading, setIsExplainLoading] = useState(false);
    useEffect(() => { async function fetchDueQuestions() { if (!userId) return; setIsLoading(true); setMessage(''); setExplanation(''); let apiUrl = `${NODE_BASE_URL}/api/questions/user/${userId}`; if (reviewContext?.subject && reviewContext?.topic) { apiUrl += `/subject/${encodeURIComponent(reviewContext.subject)}/topic/${encodeURIComponent(reviewContext.topic)}/due`; } else if (reviewContext?.subject) { apiUrl += `/subject/${encodeURIComponent(reviewContext.subject)}/due`; } else { apiUrl += '/due'; } try { const response = await fetch(apiUrl); if (!response.ok) throw new Error(`Failed to fetch due questions (status: ${response.status}).`); const data = await response.json(); setDueQuestions(data); setCurrentIndex(0); setShowAnswer(false); if (data.length === 0) { setMessage('No questions are currently due for this selection.'); } } catch (error) { setMessage(error.message); console.error("Fetch error:", error); } finally { setIsLoading(false); } } fetchDueQuestions(); }, [userId, reviewContext]);
    const advanceToNextQuestion = (userMessage = '') => { if (currentIndex < dueQuestions.length - 1) { setCurrentIndex(currentIndex + 1); setShowAnswer(false); setExplanation(''); setMessage(userMessage); } else { setMessage(userMessage || 'Congratulations! You have completed all your reviews for now.'); setDueQuestions([]); } };
    const handleReview = async (quality) => { if (currentIndex >= dueQuestions.length) return; const currentQuestion = dueQuestions[currentIndex]; try { const response = await fetch(`${NODE_BASE_URL}/api/review/${currentQuestion._id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ quality }), }); if (!response.ok) throw new Error('Failed to submit review.'); advanceToNextQuestion(); } catch (error) { setMessage(error.message); } };
    const handleExplain = async (explainFurther = false) => { if (currentIndex >= dueQuestions.length) return; const currentQuestion = dueQuestions[currentIndex]; setIsExplainLoading(true); if (!explainFurther) setExplanation(''); setMessage(''); try { const payload = { question: currentQuestion.questionText, answer: currentQuestion.answerText, previous_explanation: explainFurther ? explanation : null }; const response = await fetch(`${FLASK_BASE_URL}/explain`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), }); const data = await response.json(); if (!response.ok) { throw new Error(data.error || 'Failed to get explanation from AI service.'); } setExplanation(data.explanation); } catch (error) { setMessage(`Explanation Error: ${error.message}`); console.error("Explanation fetch error:", error); } finally { setIsExplainLoading(false); } };
    const handleFlagImproper = async () => { if (currentIndex >= dueQuestions.length) return; const currentQuestion = dueQuestions[currentIndex]; if (window.confirm("Are you sure you want to mark this question as improper? It will be removed from all future reviews.")) { try { const response = await fetch(`${NODE_BASE_URL}/api/questions/${currentQuestion._id}/flag-improper`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, }); const data = await response.json(); if (!response.ok) { throw new Error(data.message || 'Failed to flag question.'); } advanceToNextQuestion('Question flagged and removed from reviews.'); } catch (error) { setMessage(`Error flagging question: ${error.message}`); } } };
    if (isLoading) return <p className="text-center text-slate-400 py-10">Loading your review session...</p>; if (dueQuestions.length === 0 || currentIndex >= dueQuestions.length) { return ( <Card className="p-8 text-center"> <p className="text-xl text-slate-300 mb-6">{message || 'No questions are currently due for this selection.'}</p> <Button onClick={onFinishReview} variant="primary" disabled={isProcessing}>Back to Dashboard</Button> </Card> ); } 
    
    const currentQuestion = dueQuestions[currentIndex]; 
    let reviewTitle = "Review Session"; if (reviewContext?.subject && reviewContext?.topic) { reviewTitle = `Reviewing Topic: ${reviewContext.topic}`; } else if (reviewContext?.subject) { reviewTitle = `Reviewing Subject: ${reviewContext.subject}`; }
    
    return (
        <div>
            <div className="flex justify-between items-baseline mb-6"> <h2 className="text-3xl font-bold text-white">{reviewTitle}</h2> <span className="text-xl font-medium text-slate-400">({currentIndex + 1} / {dueQuestions.length})</span> </div>
            {/* --- UPDATED padding --- */}
            <Card padding="p-8 md:p-10"> 
                <div key={currentQuestion._id}> 
                    
                    {/* --- DIAGRAM RENDERING - UNCHANGED --- */}
                    {currentQuestion.questionType === 'image' && currentQuestion.imageUrl ? (
                        <div className="mb-6">
                            <p className="text-2xl font-semibold text-white mb-4">{currentQuestion.questionText}</p>
                            <img 
                                src={`${FLASK_BASE_URL}${currentQuestion.imageUrl}`} 
                                alt="Diagram" 
                                className="w-full max-w-lg max-h-96 object-contain mx-auto rounded-lg border border-slate-300" 
                            />
                        </div>
                    ) : (
                        // Otherwise, just show the text question
                        <p className="text-2xl font-semibold text-white mb-8 min-h-[4rem]">{currentQuestion.questionText}</p> 
                    )}
                    {/* --- END DIAGRAM RENDERING --- */}
                    
                    {!showAnswer && (<Button onClick={() => setShowAnswer(true)} className="w-full justify-center text-lg py-3">Show Answer</Button>)} 
                    {showAnswer && ( <div className="space-y-8"> <div className="border-t border-slate-600 pt-6"> <p className="text-lg font-semibold text-slate-100 mb-2">Answer:</p> <div className="text-lg text-slate-200 bg-slate-700 p-4 rounded-lg prose" dangerouslySetInnerHTML={{ __html: currentQuestion.answerText.replace(/\n/g, '<br />') }} />
</div> <div className="border-t border-slate-600 pt-6 space-y-4"> <div className="flex flex-wrap gap-3 items-center justify-between"> <div className="flex flex-wrap gap-3">
    {/* --- THIS IS THE FIX --- */}
    <Button onClick={() => handleExplain(false)} disabled={isExplainLoading || isProcessing} variant="secondary"> {isExplainLoading && !explanation ? 'Getting Explanation...' : 'Explain using AI'} </Button> 
    {/* --- END OF THE FIX (Added >) --- */}
    {explanation && ( <Button onClick={() => handleExplain(true)} disabled={isExplainLoading || isProcessing} variant="secondary"> {isExplainLoading ? 'Getting More Details...' : 'Explain Further'} </Button> )} </div> <Button onClick={handleFlagImproper} disabled={isExplainLoading || isProcessing} variant="ghost" className="text-red-500 hover:bg-red-900/50 hover:text-red-500 text-sm"> Mark as Improper Question </Button> </div> {isExplainLoading && <p className="text-sm text-slate-400"><i>Generating explanation...</i></p>} {message && !isExplainLoading && !explanation && <p className="text-sm text-red-500">{message}</p>} {/* --- UPDATED AI explanation box with new colors --- */} {explanation && !isExplainLoading && ( <div className="bg-[#00D4FF]/10 border border-[#00D4FF]/50 p-4 rounded-lg text-[#00D4FF] space-y-2 shadow-sm"> <strong className="block text-sm font-medium">AI Explanation:</strong> <p className="text-sm whitespace-pre-wrap">{explanation}</p> </div> )} </div> <div className="border-t border-slate-600 pt-6"> <p className="text-md font-semibold text-slate-200 mb-4">How well did you remember this?</p> <div className="grid grid-cols-2 md:grid-cols-4 gap-4"> <Button onClick={() => handleReview(0)} variant="danger" className="text-base py-3 justify-center">Forgot</Button> <Button onClick={() => handleReview(2)} className="text-base py-3 justify-center bg-orange-500 hover:bg-orange-600 focus:ring-orange-400 text-white border-transparent">Incorrect</Button> {/* --- UPDATED 'Good' button with new gradient --- */} <Button onClick={() => handleReview(4)} className="text-base py-3 justify-center bg-gradient-to-r from-[#090979] to-[#00D4FF] hover:from-[#090979] hover:to-[#00bfff] focus:ring-[#00D4FF] text-white border-transparent">Good</Button> <Button onClick={() => handleReview(5)} variant="success" className="text-base py-3 justify-center">Perfect</Button> </div> </div> </div> )} </div> </Card>
        </div>
    );
}

// --- UPDATED StatisticsPage (UI Updated) ---
function StatisticsPage({ userId, onBack, isProcessing }) {
    const [statsData, setStatsData] = useState(null); const [isLoading, setIsLoading] = useState(true); const [error, setError] = useState(''); const [activePieIndex, setActivePieIndex] = useState(0);
    useEffect(() => { async function fetchStats() { if (!userId) return; setIsLoading(true); setError(''); try { const response = await fetch(`${NODE_BASE_URL}/api/stats/user/${userId}/performance`); if (!response.ok) { let errData; try { errData = await response.json(); } catch(e){ errData = { message: response.statusText } }; throw new Error(errData.message || 'Failed to fetch performance stats.'); } const data = await response.json(); setStatsData(data); } catch (err) { setError(err.message); console.error("Error fetching stats:", err); } finally { setIsLoading(false); } } fetchStats(); }, [userId]);
    const formatQuality = (quality) => quality != null ? quality.toFixed(2) : 'N/A';
    const barChartData = (statsData?.subjects || []).map(s => ({ name: s.subject, 'Average Score': typeof s.subjectAverageQuality === 'number' ? s.subjectAverageQuality : 0 })).sort((a, b) => b['Average Score'] - a['Average Score']); 
    const qualityMap = { 0: 'Forgot', 1: 'Incorrect (Hard)', 2: 'Incorrect (Recalled)', 3: 'Correct (Hard)', 4: 'Good', 5: 'Perfect' }; 
    const COLORS = { 0: '#EF4444', 1: '#F97316', 2: '#EAB308', 3: '#84CC16', 4: '#22C55E', 5: '#00D4FF', fallback: '#94A3B8' }; 
    const pieChartData = (statsData?.qualityDistribution || []).map(item => ({ quality: item.quality, name: qualityMap[item.quality] || `Score ${item.quality}`, value: item.count }));
    const renderActiveShape = (props) => { const { cx, cy, midAngle, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value } = props; const sin = Math.sin(-RADIAN * midAngle); const cos = Math.cos(-RADIAN * midAngle); const sx = cx + (outerRadius + 10) * cos; const sy = cy + (outerRadius + 10) * sin; const mx = cx + (outerRadius + 30) * cos; const my = cy + (outerRadius + 30) * sin; const ex = mx + (cos >= 0 ? 1 : -1) * 22; const ey = my; const textAnchor = cos >= 0 ? 'start' : 'end'; return ( <g> <text x={cx} y={cy} dy={8} textAnchor="middle" fill={fill} className="text-sm font-semibold">{payload.name}</text> <Sector cx={cx} cy={cy} innerRadius={innerRadius} outerRadius={outerRadius} startAngle={startAngle} endAngle={endAngle} fill={fill} /> <Sector cx={cx} cy={cy} startAngle={startAngle} endAngle={endAngle} innerRadius={outerRadius + 6} outerRadius={outerRadius + 10} fill={fill} /> <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} fill="none"/> <circle cx={ex} cy={ey} r={2} fill={fill} stroke="none"/> <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} textAnchor={textAnchor} fill="#e2e8f0" className="text-sm">{`${value} Reviews`}</text> <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} dy={18} textAnchor={textAnchor} fill="#94a3b8" className="text-xs"> {`(${(percent * 100).toFixed(2)}%)`} </text> </g> ); }; const RADIAN = Math.PI / 180; const onPieEnter = (_, index) => { setActivePieIndex(index); };
    if (isLoading) return <p className="text-center text-slate-400 py-10">Loading statistics...</p>; if (error) return ( <Card className="p-8 text-center"> <p className="text-xl text-red-500 mb-6">Error: {error}</p> <Button onClick={onBack} variant="secondary" disabled={isProcessing}>Back to Dashboard</Button> </Card> ); const totalReviewsForPie = pieChartData.reduce((sum, entry) => sum + entry.value, 0); if (!statsData || ((!statsData.subjects || statsData.subjects.length === 0) && totalReviewsForPie === 0)) { return ( <Card className="p-8 text-center"> <p className="text-xl text-slate-300 mb-6">No statistics data available yet. Complete some reviews first!</p> <Button onClick={onBack} variant="secondary" disabled={isProcessing}>Back to Dashboard</Button> </Card> ); }
    return (
        <div> 
            <Button onClick={onBack} variant="secondary" className="mb-6" disabled={isProcessing}>← Back to Dashboard</Button> 
            <h2 className="text-4xl font-extrabold text-white mb-8">Your Learning Statistics</h2> 
            {/* --- UPDATED padding --- */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6"> <Card className="lg:col-span-2" padding="p-8"> <h3 className="text-xl font-semibold mb-6 text-center text-white">Subject Strength Comparison</h3> {barChartData.length > 0 ? ( <ResponsiveContainer width="100%" height={350}> <BarChart data={barChartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}> <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} /> <XAxis dataKey="name" fontSize={12} stroke="#94a3b8" /> <YAxis domain={[0, 5]} stroke="#94a3b8" /> <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "none", borderRadius: "0.5rem" }} /> <Legend wrapperStyle={{ color: "#e2e8f0" }} /> <Bar dataKey="Average Score" fill="#090979" /> </BarChart> </ResponsiveContainer> ) : <p className="text-center text-slate-400 py-10">No subject performance data yet.</p>} </Card> <Card className="p-8"> <h3 className="text-xl font-semibold mb-6 text-center text-white">Review Quality Breakdown</h3> {totalReviewsForPie > 0 ? ( <ResponsiveContainer width="100%" height={350}> <PieChart> <Pie activeIndex={activePieIndex} activeShape={renderActiveShape} data={pieChartData} cx="50%" cy="50%" innerRadius={70} outerRadius={100} fill="#8884d8" dataKey="value" onMouseEnter={onPieEnter} > {pieChartData.map((entry, index) => ( <Cell key={`cell-${index}`} fill={COLORS[entry.quality] || COLORS.fallback} /> ))} </Pie> <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "none", borderRadius: "0.5rem" }}/> </PieChart> </ResponsiveContainer> ) : <p className="text-center text-slate-400 py-10">No review quality data yet.</p>} </Card> </div> <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6"> <Card className="p-8"> <h3 className="text-xl font-semibold mb-4 text-green-500">Strong Subjects</h3> {statsData.strongSubjects && statsData.strongSubjects.length > 0 ? ( <ul className="list-disc pl-5 space-y-1 text-slate-200"> {statsData.strongSubjects.map(s => ( <li key={s.subject}> <strong>{s.subject}</strong> (Avg Score: {formatQuality(s.subjectAverageQuality)}) </li> ))} </ul> ) : ( <p className="text-slate-400">Keep reviewing! (Requires avg score &gt; 4.0)</p> )} </Card> <Card className="p-8"> <h3 className="text-xl font-semibold mb-4 text-red-500">Areas to Focus On</h3> {statsData.weakSubjects && statsData.weakSubjects.length > 0 ? ( <ul className="list-disc pl-5 space-y-1 text-slate-200"> {statsData.weakSubjects.map(s => ( <li key={s.subject}> <strong>{s.subject}</strong> (Avg Score: {formatQuality(s.subjectAverageQuality)}) </li> ))} </ul> ) : ( <p className="text-slate-400">Looking good! (Identified if avg score &lt; 2.8)</p> )} </Card> </div> <Card className="p-8"> <h3 className="text-2xl font-semibold mb-6 text-white">Detailed Subject Breakdown</h3> {statsData.subjects && statsData.subjects.length > 0 ? ( <div className="space-y-5"> {statsData.subjects.map(s => ( <div key={s.subject} className="border-b border-slate-600 pb-5 last:border-b-0 last:pb-0"> <h4 className="text-xl font-semibold text-slate-100">{s.subject} - <span className="font-medium">Overall Avg: {formatQuality(s.subjectAverageQuality)}</span> <span className="text-sm font-normal text-slate-400">({s.subjectReviewCount} total reviews)</span></h4> {s.topics && s.topics.length > 0 ? ( <ul className="list-disc pl-6 mt-3 space-y-1.5"> {s.topics.sort((a,b) => a.topicName.localeCompare(b.topicName)).map(t => ( <li key={t.topicName} className="text-slate-300"> {t.topicName}: <span className="font-medium text-slate-100">Avg {formatQuality(t.averageQuality)}</span> <span className="text-sm text-slate-400">({t.reviewCount} reviews)</span> </li> ))} </ul> ) : <p className="pl-6 text-slate-400 italic">No specific topic data.</p>} </div> ))} </div> ) : <p className="text-slate-400">No subject data yet.</p>} </Card>
        </div>
    );
}

// --- UPDATED AdminDashboard (UI Updated) ---
function AdminDashboard({ userId, onBack, isProcessing }) {
    const [view, setView] = useState('students'); const [studentData, setStudentData] = useState([]); const [subjectData, setSubjectData] = useState([]); const [isLoading, setIsLoading] = useState(true); const [error, setError] = useState('');
    useEffect(() => { const fetchData = async () => { if (!userId) return; setIsLoading(true); setError(''); try { const [studentRes, subjectRes] = await Promise.all([ fetch(`${NODE_BASE_URL}/api/admin/student-performance`), fetch(`${NODE_BASE_URL}/api/admin/subject-difficulty`) ]); if (!studentRes.ok) { const err = await studentRes.json(); throw new Error(`Student Stats Error: ${err.message}`); } if (!subjectRes.ok) { const err = await subjectRes.json(); throw new Error(`Subject Stats Error: ${err.message}`); } const studentData = await studentRes.json(); const subjectData = await subjectRes.json(); setStudentData(studentData); setSubjectData(subjectData); } catch (err) { setError(err.message); console.error("Error fetching admin stats:", err); } finally { setIsLoading(false); } }; fetchData(); }, [userId]);
    const formatQuality = (quality) => quality != null ? quality.toFixed(2) : 'N/A';
    const qualityColor = (quality) => { if (quality == null) return 'text-slate-100'; if (quality < 2.8) return 'text-red-500'; if (quality >= 4.0) return 'text-green-500'; return 'text-slate-100'; };
    return (
        <div>
            <Button onClick={onBack} variant="secondary" className="mb-6" disabled={isProcessing}>← Back to Dashboard</Button>
            <h2 className="text-4xl font-extrabold text-white mb-8">Admin Panel</h2>
            <div className="mb-6 border-b border-slate-600">
                <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                    {/* --- UPDATED 'Tabs' with new colors --- */}
                    <button onClick={() => setView('students')} className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-lg ${view === 'students' ? 'border-[#00D4FF] text-[#00D4FF]' : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-500'}`}> Student Performance </button>
                    <button onClick={() => setView('subjects')} className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-lg ${view === 'subjects' ? 'border-[#00D4FF] text-[#00D4FF]' : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-500'}`}> Subject Difficulty </button>
                </nav>
            </div>
            {isLoading && <p className="text-center text-slate-400 py-10">Loading admin data...</p>}
            {error && <p className="text-center text-red-500 py-10">Error: {error}</p>}
            {!isLoading && !error && view === 'students' && (
                <Card padding="p-0">
                    {/* --- UPDATED padding --- */}
                    <div className="p-8"> <h3 className="text-2xl font-semibold text-white">Student Performance</h3> <p className="mt-1 text-slate-300">Cognitive level (average quality score) for all students. A lower score indicates more difficulty.</p> </div>
                    <table className="min-w-full divide-y divide-slate-600">
                        <thead className="bg-slate-700"> <tr> <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">Student</th> <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">Avg. Score (0-5)</th> <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">Total Reviews</th> </tr> </thead>
                        <tbody className="bg-slate-800 divide-y divide-slate-600">
                            {studentData.length > 0 ? studentData.map((student) => ( <tr key={student.userId}> <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-100">{student.username}</td> <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${qualityColor(student.averageQuality)}`}> {formatQuality(student.averageQuality)} </td> <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-400">{student.reviewCount}</td> </tr> )) : ( <tr><td colSpan="3" className="text-center p-4 text-slate-400">No student review data found.</td></tr> )}
                        </tbody>
                    </table>
                </Card>
            )}
            {!isLoading && !error && view === 'subjects' && (
                <Card padding="p-0">
                     {/* --- UPDATED padding --- */}
                     <div className="p-8"> <h3 className="text-2xl font-semibold text-white">Subject Difficulty</h3> <p className="mt-1 text-slate-300">Subjects ranked by average difficulty (lowest score = most difficult) across all students. (Requires 5+ reviews).</p> </div>
                    <table className="min-w-full divide-y divide-slate-600">
                        <thead className="bg-slate-700"> <tr> <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">Subject</th> <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">Avg. Score (0-5)</th> <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">Total Reviews</th> </tr> </thead>
                        <tbody className="bg-slate-800 divide-y divide-slate-600">
                            {subjectData.length > 0 ? subjectData.map((subject) => ( <tr key={subject.subject}> <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-100">{subject.subject}</td> <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${qualityColor(subject.averageQuality)}`}> {formatQuality(subject.averageQuality)} </td> <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-400">{subject.reviewCount}</td> </tr> )) : ( <tr><td colSpan="3" className="text-center p-4 text-slate-400">No subjects have enough review data (5+ reviews) to analyze.</td></tr> )}
                        </tbody>
                    </table>
                </Card>
            )}
        </div>
    );
}

// ========= MAIN APP COMPONENT (With State Lifted & Navbar) =========
function App() {
    const [user, setUser] = useState(null);
    const [currentView, setCurrentView] = useState('login'); // 'login', 'register', 'register-admin', 'dashboard', 'review', 'statistics', 'admin'
    const [reviewContext, setReviewContext] = useState(null);
    const [isProcessingPdf, setIsProcessingPdf] = useState(false);
    const [processingMessage, setProcessingMessage] = useState('');
    const [refreshKey, setRefreshKey] = useState(0); 
    const [existingSubjects, setExistingSubjects] = useState([]);

    useEffect(() => { 
        const storedUser = localStorage.getItem('loggedInUser'); 
        if (storedUser) { 
            const userObject = JSON.parse(storedUser); 
            setUser(userObject); 
            if (userObject.role === 'admin') {
                setCurrentView('admin');
            } else {
                setCurrentView('dashboard'); 
            }
        }
    }, []);
    
    useEffect(() => {
        if (user) {
            const fetchSubjects = async () => {
                try {
                    const subjectsRes = await fetch(`${NODE_BASE_URL}/api/questions/user/${user._id}/subjects`);
                    if (!subjectsRes.ok) throw new Error('Failed to fetch subjects.');
                    const subjectsData = await subjectsRes.json();
                    setExistingSubjects(subjectsData);
                } catch (error) { console.error("Failed to fetch subjects:", error); }
            };
            fetchSubjects();
        }
    }, [user, refreshKey]); 

    const handleLoginSuccess = (loggedInUser) => { 
        setUser(loggedInUser); 
        localStorage.setItem('loggedInUser', JSON.stringify(loggedInUser)); 
        if (loggedInUser.role === 'admin') {
            setCurrentView('admin');
        } else {
            setCurrentView('dashboard'); 
        }
    };
    
    const handleProcessAndSave = async ({ file, subject, topic }) => {
        if (!file || !subject.trim() || !topic.trim() || !user) { setProcessingMessage('Error: Invalid data received.'); return; }
        setIsProcessingPdf(true);
        setProcessingMessage('Step 1/2: Sending file to processing service... This may take several minutes.');
        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('subject', subject.trim());
            formData.append('topic', topic.trim());
            formData.append('user', user._id); 
            const response = await fetch(`${NODE_BASE_URL}/api/nlp/process-and-save`, {
                method: 'POST',
                body: formData,
            });
            const saveData = await response.json();
            if (!response.ok) { throw new Error(saveData?.message || 'Failed to process and save file.'); }
            setProcessingMessage(saveData.message); 
            setRefreshKey(prevKey => prevKey + 1); 
        } catch (error) {
            console.error("Error during upload/save process:", error);
            setProcessingMessage(`Error: ${error.message}`);
        } finally {
            setIsProcessingPdf(false);
            setTimeout(() => setProcessingMessage(''), 7000); 
        }
    };

    const handleLogout = () => { setUser(null); localStorage.removeItem('loggedInUser'); setCurrentView('login'); setReviewContext(null); };
    const startReviewSession = (subject = null, topic = null) => { if (isProcessingPdf) return; setReviewContext(subject ? { subject, topic } : null); setCurrentView('review'); };
    const finishReviewSession = () => { setCurrentView('dashboard'); setReviewContext(null); };
    const viewStatistics = () => { if (isProcessingPdf) return; setCurrentView('statistics'); };
    const goToDashboard = () => setCurrentView('dashboard');
    const switchToRegister = () => setCurrentView('register');
    const switchToLogin = () => setCurrentView('login');
    const switchToAdminRegister = () => setCurrentView('register-admin'); 
    const viewAdminPanel = () => { if (isProcessingPdf) return; setCurrentView('admin'); }; 

    // Renders the *content* of the page (Dashboard, Quiz, Stats)
    const renderView = () => {
        if (!user) return null; // Should be handled by renderApp, but as a safeguard

        switch (currentView) {
            case 'review':
                return ( 
                    <ReviewQuiz 
                        userId={user._id} 
                        onFinishReview={finishReviewSession} 
                        reviewContext={reviewContext} 
                        isProcessing={isProcessingPdf} 
                    /> 
                );
            case 'statistics':
                return <StatisticsPage 
                            userId={user._id} 
                            onBack={goToDashboard} 
                            isProcessing={isProcessingPdf} 
                        />;
            case 'admin':
                return user.role === 'admin' ? 
                    <AdminDashboard 
                        userId={user._id} 
                        onBack={goToDashboard} 
                        isProcessing={isProcessingPdf} 
                    /> 
                    : <Dashboard 
                        user={user} 
                        onStartReview={startReviewSession} 
                        isProcessing={isProcessingPdf}
                        processingMessage={processingMessage}
                        onProcessPdf={handleProcessAndSave}
                        listKey={refreshKey}
                        onUpdate={() => setRefreshKey(prevKey => prevKey + 1)} 
                        existingSubjects={existingSubjects}
                    />;
            case 'dashboard':
            default:
                return <Dashboard 
                        user={user} 
                        onStartReview={startReviewSession} 
                        isProcessing={isProcessingPdf}
                        processingMessage={processingMessage}
                        onProcessPdf={handleProcessAndSave}
                        listKey={refreshKey}
                        onUpdate={() => setRefreshKey(prevKey => prevKey + 1)} 
                        existingSubjects={existingSubjects}
                    />;
        }
    };

    // Renders the entire application, deciding between Auth and Logged-In state
    const renderApp = () => {
        if (user) {
            // Main App View (with Navbar and Content)
            return (
                <>
                    <Navbar 
                        user={user}
                        currentView={currentView}
                        onDashboardClick={currentView === 'review' ? finishReviewSession : goToDashboard}
                        onViewStatsClick={viewStatistics}
                        onViewAdminClick={viewAdminPanel}
                        onLogoutClick={handleLogout}
                    />
                    {/* --- UPDATED main padding --- */}
                    <main className="max-w-7xl mx-auto py-12 px-6 sm:px-8 lg:px-10">
                        {renderView()}
                    </main>
                </>
            );
        }
        
        // Auth Views (no Navbar)
        switch (currentView) {
            case 'register':
                return <Register onSwitchToLogin={switchToLogin} onSwitchToAdminRegister={switchToAdminRegister} />;
            case 'register-admin':
                return <AdminRegister onSwitchToLogin={switchToLogin} />;
            case 'login':
            default:
                return <Login onLoginSuccess={handleLoginSuccess} onSwitchToRegister={switchToRegister} onSwitchToAdminRegister={switchToAdminRegister} />;
        }
    };

    return (
        // --- UPDATED background color with new dark gradient ---
        <div className="bg-gradient-to-b from-[#020024] to-[#090979] min-h-screen font-sans text-slate-100">
            {renderApp()}
        </div>
    );
}

export default App;