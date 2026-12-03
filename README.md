# HIREVIA – AI-Powered Job Portal

HIREVIA is a modern AI-powered job portal designed to simplify the job search and recruitment process. It connects job seekers with opportunities and provides AI-based resume analysis to help candidates improve their resumes.

## Features

- **User Authentication:** Sign up and login functionality.
- **User Profile:** Create and update personal and professional details.
- **Job Listings:** Browse and search available job opportunities.
- **Save Jobs:** Save interesting job listings.
- **Job Applications:** Apply for jobs and view application history.
- **AI Resume Analyzer:** Upload a PDF resume and receive AI-powered feedback.
- **Resume Upload:** Upload and store resume files.
- **Admin Dashboard:** Manage job listings and view registered users.
- **Responsive Design:** User-friendly interface for desktop and mobile devices.

## Tech Stack

**Frontend**
- React.js
- Vite
- HTML
- CSS
- JavaScript

**Backend**
- Node.js
- Express.js

**Database**
- PostgreSQL

**AI Integration**
- Google Gemini API

## Project Structure

```text
Hirevia/
├── backend/
│   ├── db.js
│   ├── server.js
│   └── package.json
├── public/
├── src/
│   ├── App.jsx
│   ├── AdminPanel.jsx
│   ├── Login.jsx
│   ├── Signup.jsx
│   └── Profile.jsx
├── package.json
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/rachana24beit/Hirevia.git
cd Hirevia
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Install backend dependencies

```bash
cd backend
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the backend folder.

Add the required PostgreSQL database credentials, JWT secret, and Gemini API key using the variable names expected by the backend code.

### 5. Start the backend

From the backend folder, run:

```bash
node server.js
```

### 6. Start the frontend

Open another terminal in the main Hirevia folder and run:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Security

- API keys and database credentials must remain private.
- Never upload `.env` files or user-uploaded resumes to GitHub.

## Project Goal

The goal of HIREVIA is to make job searching easier and help candidates improve their resumes through AI-powered insights.

---

**Developed as an Internship Project.**