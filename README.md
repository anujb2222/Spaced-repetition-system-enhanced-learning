# 🧠 Spaced Repetition System for Enhanced Learning

## 📘 Overview

The **Spaced Repetition System for Enhanced Learning** is an intelligent learning platform that combines **Natural Language Processing (NLP)** and the **SM-2 Spaced Repetition Algorithm** to improve long-term knowledge retention.

The system automatically extracts content from uploaded PDF study materials, generates meaningful question–answer pairs, and schedules personalized revision sessions based on learner performance. By automating content creation and optimizing review intervals, the platform helps students study more efficiently while reducing manual effort.

---

## Features

### 📄 Automated PDF Processing
- Upload study materials in PDF format.
- Extract and preprocess text automatically.
- Identify key concepts from learning materials.

### ❓ Intelligent Question–Answer Generation
- Generate question–answer pairs automatically.
- Apply semantic analysis and relevance filtering.
- Ensure educational quality using NLP techniques.

### 🧠 Adaptive Spaced Repetition
- Uses the SM-2 algorithm for personalized revision schedules.
- Dynamically adjusts review intervals based on learner performance.
- Improves long-term memory retention.

### 📊 Progress Tracking Dashboard
- Monitor learning progress and revision history.
- Track performance metrics and retention levels.
- Provide cognitive-level feedback.

### 🌐 Responsive User Interface
- Accessible across desktop and mobile devices.
- Clean and intuitive learning experience.

---

## Technologies Used

### Frontend
- React.js 18.2.0
- Bootstrap 5.3.3
- HTML5
- CSS3
- JavaScript (ES6+)

### Backend
- Node.js 18.17.1
- Express.js 4.18.2
- REST API Architecture

### Database
- MongoDB 6.0.13

### NLP & Machine Learning
- Python 3.9.13
- spaCy 3.7.2
- NLTK 3.8.1
- Transformers 4.40.1
- Semantic Similarity Analysis
- Question–Answer Generation Models

### PDF Processing
- pdfplumber 0.10.2

### Development Tools
- npm 9.6.7
- pip 23.3.1
- PM2 5.3.0
- Git
- VS Code 1.89.0

### Algorithms
- SM-2 Spaced Repetition Algorithm
- NLP-based Text Extraction
- Tokenization
- Named Entity Recognition (NER)
- Part-of-Speech Tagging
- Semantic Similarity Scoring

---

## System Workflow

1. User uploads study material in PDF format.
2. Text is extracted and cleaned using NLP preprocessing techniques.
3. Important concepts are identified from the content.
4. Question–answer pairs are generated automatically.
5. Generated content is stored in the database.
6. The SM-2 algorithm schedules personalized revision sessions.
7. User performance is analyzed after each review.
8. Future review intervals are adjusted dynamically for better retention.

---

## Objectives

- Automate question–answer generation from educational materials.
- Improve long-term memory retention using spaced repetition.
- Reduce manual effort in revision preparation.
- Provide personalized learning experiences.
- Enable continuous progress tracking and performance analysis.


---

## 📸 Screenshots

### 1. Login Page
The login page allows users to securely access the system using their credentials. New users can register as Student or Admin.

<p align="center">
  <img src="./screenshots/fig01.png" width="900">
</p>

---

### 2. Dashboard
The dashboard provides an overview of user activity, study progress, and quick access to features.

<p align="center">
  <img src="./screenshots/fig02.png" width="900">
</p>

---

### 3. Study Sets Management
Users can view, organize, and manage all their study sets in a structured format.

<p align="center">
  <img src="./screenshots/fig03.png" width="900">
</p>

---

### 4. Upload Study Set
Users can upload new study materials which are processed by the NLP engine.

<p align="center">
  <img src="./screenshots/fig04.png" width="900">
</p>

---

### 5. Study Set Hierarchy
Displays subjects and topics in an expandable structured format.

<p align="center">
  <img src="./screenshots/fig05.png" width="900">
</p>

---

### 6. Review Session - Topic View
Shows available questions for a selected topic in spaced repetition mode.

<p align="center">
  <img src="./screenshots/fig06.png" width="900">
</p>

---

### 7. Review Session - Question View
Users attempt to answer questions before revealing the solution.

<p align="center">
  <img src="./screenshots/fig07.png" width="900">
</p>

---

### 8. Review Session - Answer Evaluation
Users view answers and provide feedback (Forgot, Incorrect, Good, Perfect).

<p align="center">
  <img src="./screenshots/fig08.png" width="900">
</p>

---

### 9. AI Explanation View
AI provides detailed explanations for better conceptual understanding.

<p align="center">
  <img src="./screenshots/fig09.png" width="900">
</p>

---

### 10. Improper Question Dialog
System confirmation before removing a question from future reviews.

<p align="center">
  <img src="./screenshots/fig10.png" width="900">
</p>

---

### 11. Learning Statistics
Shows subject-wise performance and review quality distribution.

<p align="center">
  <img src="./screenshots/fig11.png" width="900">
</p>

---

### 12. Performance Analysis
Detailed breakdown of strong and weak subjects.

<p align="center">
  <img src="./screenshots/fig12.png" width="900">
</p>

---

### 13. Strong vs Weak Subjects
Highlights areas that need improvement.

<p align="center">
  <img src="./screenshots/fig13.png" width="900">
</p>

---

### 14. Admin - Subject Difficulty
Shows subject difficulty based on student performance.

<p align="center">
  <img src="./screenshots/fig15.png" width="900">
</p>

---


## License

This project is developed for academic and educational purposes.
