-- SQL Database Schema for HiredUp.io Full-Stack App

-- Companies (Employer Accounts) table
CREATE TABLE IF NOT EXISTS companies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    industry TEXT DEFAULT '',
    size TEXT DEFAULT '',
    description TEXT DEFAULT '',
    logo_initial TEXT DEFAULT '',
    website TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
);

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    strength INTEGER DEFAULT 15,
    gpa REAL DEFAULT 0.0,
    bio TEXT DEFAULT '',
    school TEXT DEFAULT '',
    degree TEXT DEFAULT '',
    grad_year TEXT DEFAULT '',
    skills TEXT DEFAULT '[]', -- JSON string of skills
    applied_count INTEGER DEFAULT 0,
    offers_count INTEGER DEFAULT 0,
    resume_filename TEXT DEFAULT '',
    theme TEXT DEFAULT 'blurple'
);

-- Job listings table
CREATE TABLE IF NOT EXISTS jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company TEXT NOT NULL,
    role TEXT NOT NULL,
    category TEXT NOT NULL,
    type TEXT NOT NULL,
    location TEXT NOT NULL,
    is_remote INTEGER DEFAULT 0, -- 0 for false, 1 for true
    compensation TEXT NOT NULL,
    deadline TEXT NOT NULL,
    level TEXT NOT NULL, -- Entry or Intermediate
    about TEXT NOT NULL,
    requirements TEXT NOT NULL, -- JSON string array of requirements
    skills TEXT NOT NULL, -- JSON string array of skill tags
    screening_questions TEXT NOT NULL -- JSON string array of questions
);

-- Applications table
CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    job_id INTEGER NOT NULL,
    status TEXT DEFAULT 'Applied', -- Applied, In Review, Interview, Offer, Rejected
    cover_letter TEXT DEFAULT '',
    date_applied TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(job_id) REFERENCES jobs(id)
);

-- Saved Jobs Wishlist table
CREATE TABLE IF NOT EXISTS saved_jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    job_id INTEGER NOT NULL,
    notes TEXT DEFAULT '',
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(job_id) REFERENCES jobs(id),
    UNIQUE(user_id, job_id)
);

-- Chat messages table
CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    chat_partner TEXT NOT NULL, -- company name, e.g. Stripe
    sender TEXT NOT NULL, -- 'user' or 'recruiter'
    text TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id)
);

-- Support Tickets table
CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    subject TEXT NOT NULL,
    category TEXT NOT NULL, -- bug, feature, question
    message TEXT NOT NULL,
    status TEXT DEFAULT 'Open',
    FOREIGN KEY(user_id) REFERENCES users(id)
);
