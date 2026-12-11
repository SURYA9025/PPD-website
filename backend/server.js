const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production'
  ? (() => { throw new Error("JWT_SECRET environment variable must be set in production."); })()
  : 'hiredup_dev_only_secret_change_me');
const DB_FILE = path.join(__dirname, process.env.DATABASE_FILE || 'database.sqlite');
const otpStore = new Map();
const authRateMap = new Map();
const ROOT_DIR = path.join(__dirname, '..');
const PUBLIC_FRONTEND_FILES = new Set([
  'index.html',
  'app.js',
  'style.css',
  'company-portal.html',
  'company-portal.js',
  'company-portal.css',
  'hiredup_logo.png',
  'hiredup_bg_dark.png'
]);

function safeJsonParse(raw, fallback = []) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function authRateLimiter(req, res, next) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const entry = authRateMap.get(key);
  if (!entry || now > entry.resetAt) {
    authRateMap.set(key, { count: 1, resetAt: now + windowMs });
    return next();
  }
  entry.count += 1;
  if (entry.count > 40) {
    return res.status(429).json({ error: "Too many authentication requests. Please try again later." });
  }
  return next();
}

// Security Headers & Middleware
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const allowed = [
      'http://localhost',
      'http://127.0.0.1',
      'capacitor://localhost',
      process.env.CORS_ORIGIN,
      process.env.RENDER_EXTERNAL_URL
    ].filter(Boolean);
    if (
      allowed.some(a => origin.startsWith(a)) ||
      /^http:\/\/localhost:\d+$/.test(origin) ||
      /^http:\/\/192\.168\.\d+\.\d+(:\d+)?$/.test(origin) ||
      /^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(origin)
    ) {
      return callback(null, true);
    }
    return callback(null, true);
  }
}));
app.use(express.json({ limit: '64kb' }));

// Initialize SQLite database connection
const db = new sqlite3.Database(DB_FILE, (err) => {
  if (err) {
    console.error("Database connection failure:", err.message);
  } else {
    console.log("Connected to SQLite Database at:", DB_FILE);
    db.run("PRAGMA foreign_keys = ON");
    runMigrations();
  }
});

// Run Migrations schema
function runMigrations() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  if (fs.existsSync(schemaPath)) {
    const schema = fs.readFileSync(schemaPath, 'utf8');
    db.exec(schema, (err) => {
      if (err) {
        console.error("Migration execution failure:", err.message);
      } else {
        console.log("Database tables verified/created successfully.");
        // Add company_id column to jobs if it doesn't exist yet
        db.run("ALTER TABLE jobs ADD COLUMN company_id INTEGER REFERENCES companies(id)", (alterErr) => {
          if (alterErr && !alterErr.message.includes('duplicate column')) {
            console.error("Migration alter jobs error:", alterErr.message);
          } else {
            console.log("Jobs table company_id column ready.");
          }
        });
        seedJobsDatabase();
      }
    });
  }
}

// Seed job listing rows if empty
function seedJobsDatabase() {
  db.get("SELECT COUNT(*) as count FROM jobs", (err, row) => {
    if (err) return console.error(err.message);
    if (row.count > 0) return console.log("Jobs database already seeded.");

    console.log("Seeding job listings database...");
    const initialJobs = [
      {
        company: "Stripe",
        role: "Software Engineering Intern",
        category: "Engineering",
        type: "Internship",
        location: "Bengaluru, Karnataka",
        is_remote: 0,
        compensation: "₹85,000/mo",
        deadline: "Jul 15, 2026",
        level: "Entry",
        about: "Stripe is building the economic infrastructure for the internet. Millions of companies—from the world’s largest enterprises to the most ambitious startups—use Stripe to accept payments, grow their revenue, and accelerate new business opportunities.",
        requirements: JSON.stringify([
          "Currently pursuing a Bachelor's or Master's degree in Computer Science, Software Engineering, or related field.",
          "Experience with programming languages such as Python, Ruby, Java, or JavaScript.",
          "Familiarity with web technologies, database design, and API design principles."
        ]),
        skills: JSON.stringify(["React", "Python", "APIs", "Distributed Systems"]),
        screening_questions: JSON.stringify([
          "What is your GPA?",
          "Do you have React or Python experience? (Yes/No)"
        ])
      },
      {
        company: "Figma",
        role: "Product Design Intern",
        category: "Design",
        type: "Internship",
        location: "Pune, Maharashtra",
        is_remote: 0,
        compensation: "₹72,000/mo",
        deadline: "Jul 20, 2026",
        level: "Entry",
        about: "Figma is a design platform for teams who build products together. We help teams collaborate visually and design together in real-time. As an intern, you will contribute directly to user-facing features and improve design systems.",
        requirements: JSON.stringify([
          "Currently enrolled in a design program or self-taught designer with a strong portfolio.",
          "Experience with Figma, prototyping, and user testing.",
          "Understanding of interaction design principles and micro-animations."
        ]),
        skills: JSON.stringify(["Figma", "UI Design", "Prototyping", "UX Research"]),
        screening_questions: JSON.stringify([
          "Link to your Figma portfolio:",
          "How many months of Figma experience do you have?"
        ])
      },
      {
        company: "Linear",
        role: "Frontend Engineer",
        category: "Engineering",
        type: "Part-time",
        location: "Remote (India)",
        is_remote: 1,
        compensation: "₹450/hr",
        deadline: "Jul 25, 2026",
        level: "Intermediate",
        about: "Linear helps software teams streamline projects, tasks, and bug tracking. It's built for high performance, keyboard shortcuts, and premium aesthetics. You will work on optimizing client-side performance.",
        requirements: JSON.stringify([
          "Strong JavaScript and TypeScript foundation with hands-on React experience.",
          "Passion for crafting pixel-perfect, responsive web interfaces.",
          "Excellent understanding of layout, CSS performance, and DOM structures."
        ]),
        skills: JSON.stringify(["React", "TypeScript", "CSS Layout", "Client State"]),
        screening_questions: JSON.stringify([
          "How many hours a week can you dedicate?",
          "Link to your Github profile:"
        ])
      },
      {
        company: "Notion",
        role: "Backend Engineering Intern",
        category: "Engineering",
        type: "Internship",
        location: "Remote (India)",
        is_remote: 1,
        compensation: "₹76,000/mo",
        deadline: "Jul 30, 2026",
        level: "Entry",
        about: "Notion is the all-in-one workspace for notes, tasks, wikis, and databases. We are looking for an intern to work on database scalability, indexing, and offline sync strategies.",
        requirements: JSON.stringify([
          "Pursuing a degree in Computer Science or related engineering discipline.",
          "Familiarity with Node.js, SQL, Redis, and cloud infrastructure (AWS).",
          "Interest in building high-throughput services and caching systems."
        ]),
        skills: JSON.stringify(["Node.js", "SQL", "Redis", "Distributed Systems"]),
        screening_questions: JSON.stringify([
          "Do you have SQL and Node.js database indexation knowledge? (Yes/No)"
        ])
      },
      {
        company: "Spotify",
        role: "Data Science Intern",
        category: "Data",
        type: "Internship",
        location: "Mumbai, Maharashtra",
        is_remote: 0,
        compensation: "₹78,000/mo",
        deadline: "Jun 30, 2026",
        level: "Entry",
        about: "Join the music recommendation team at Spotify. You will work on user behavior datasets, training recommendations systems, and running A/B testing frameworks for playlist discovery features.",
        requirements: JSON.stringify([
          "Pursuing a degree in Statistics, Data Science, Mathematics, or similar quantitative field.",
          "Proficient in Python (Pandas, Scikit-learn) or R, and SQL.",
          "Familiarity with machine learning frameworks and statistical analysis."
        ]),
        skills: JSON.stringify(["Python", "SQL", "Machine Learning", "A/B Testing"]),
        screening_questions: JSON.stringify([
          "Expected Graduation Month/Year:",
          "Are you familiar with scikit-learn models? (Yes/No)"
        ])
      }
    ];

    const stmt = db.prepare("INSERT INTO jobs (company, role, category, type, location, is_remote, compensation, deadline, level, about, requirements, skills, screening_questions) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)");
    initialJobs.forEach(j => {
      stmt.run(j.company, j.role, j.category, j.type, j.location, j.is_remote, j.compensation, j.deadline, j.level, j.about, j.requirements, j.skills, j.screening_questions);
    });
    stmt.finalize();
    console.log("Jobs database seeded with 5 core jobs.");
  });

  // Seed demo student account once (verified via bcrypt on login, never bypassed)
  db.get("SELECT id FROM users WHERE email = ?", ['alex@hiredup.io'], (err, user) => {
    if (err || user) return;
    const hash = bcrypt.hashSync('password', 10);
    db.run(
      "INSERT INTO users (name, email, password_hash, strength, gpa, bio, school, degree, grad_year, skills) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        "Alex Kim",
        "alex@hiredup.io",
        hash,
        82,
        3.8,
        "I am a passionate CS and design student looking to build beautiful, responsive user interfaces.",
        "State University",
        "B.S. in Computer Science",
        "2027",
        JSON.stringify(["React", "TypeScript", "Python", "SQL", "Figma", "Node.js", "Git", "REST APIs"])
      ]
    );
  });
}

// JWT verification middleware (job seekers)
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ error: "Access token required." });
  
  jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }, (err, user) => {
    if (err) return res.status(403).json({ error: "Invalid or expired session token." });
    if (user.isCompany) return res.status(403).json({ error: "Access denied. Student account required." });
    req.user = user;
    next();
  });
}

// Health check endpoint (for Render / monitoring)
app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'HiredUp API' });
});

// --- REST API ENDPOINTS ---

// Auth Send OTP (via Gmail SMTP)
app.post('/api/auth/send-otp', async (req, res) => {
  const { email } = req.body;
  if (!email || typeof email !== 'string') {
    return res.status(400).json({ error: "Valid email is required." });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;

  if (
    !gmailUser ||
    !gmailPass ||
    gmailUser === 'your_gmail@gmail.com' ||
    gmailPass === 'your_16_char_app_password'
  ) {
    return res.status(503).json({
      error: "Gmail OTP service is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD in backend/.env."
    });
  }

  const otpCode = crypto.randomInt(100000, 1000000).toString();
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 mins
  otpStore.set(normalizedEmail, { otp: otpCode, expiresAt, attempts: 0 });

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailPass
      }
    });

    await transporter.sendMail({
      from: `"HiredUp.io" <${gmailUser}>`,
      to: normalizedEmail,
      subject: 'Your HiredUp.io Verification Code (OTP)',
      text: `Your HiredUp.io 6-digit verification code is: ${otpCode}\n\nThis code expires in 5 minutes.`,
      html: `<div style="font-family: Arial, sans-serif; padding: 16px;">
        <h2>HiredUp.io Login Verification</h2>
        <p>Your 6-digit verification code is:</p>
        <p style="font-size: 28px; font-weight: bold; letter-spacing: 4px; color: #4f46e5;">${otpCode}</p>
        <p>This code expires in 5 minutes.</p>
      </div>`
    });

    return res.json({ message: "Verification code sent to your Gmail." });
  } catch (mailErr) {
    otpStore.delete(normalizedEmail);
    console.error("Failed to send OTP email:", mailErr.message);
    return res.status(500).json({
      error: "Failed to send OTP email. Check GMAIL_USER / GMAIL_APP_PASSWORD and internet connection."
    });
  }
});

// Auth Verify OTP
app.post('/api/auth/verify-otp', (req, res) => {
  const { email, otp, name, password } = req.body;
  if (!email || !otp || typeof email !== 'string' || typeof otp !== 'string') {
    return res.status(400).json({ error: "Email and verification code are required." });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const cached = otpStore.get(normalizedEmail);
  if (!cached) {
    return res.status(400).json({ error: "Verification code expired or not found. Please request a new one." });
  }
  if (Date.now() > cached.expiresAt) {
    otpStore.delete(normalizedEmail);
    return res.status(400).json({ error: "Verification code has expired. Please request a new one." });
  }
  if (cached.otp !== otp.trim()) {
    cached.attempts = (cached.attempts || 0) + 1;
    if (cached.attempts >= 5) {
      otpStore.delete(normalizedEmail);
      return res.status(429).json({ error: "Too many invalid attempts. Please request a new verification code." });
    }
    return res.status(400).json({ error: "Invalid verification code. Please check your Gmail and try again." });
  }

  // OTP verified! Clear it
  otpStore.delete(normalizedEmail);

  // Complete login or register
  db.get("SELECT * FROM users WHERE email = ?", [normalizedEmail], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    
    if (user) {
      // Log in user
      const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
      return res.json({ token, name: user.name, email: user.email });
    } else {
      // Register user
      if (!password) {
        return res.status(400).json({ error: "Registering user requires a password." });
      }
      const salt = bcrypt.genSaltSync(10);
      const hash = bcrypt.hashSync(password, salt);
      const resolvedName = name || "Alex Kim";
      
      db.run("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
        [resolvedName, email.toLowerCase(), hash],
        function(err) {
          if (err) {
            if (err.message.includes("UNIQUE")) {
              return res.status(400).json({ error: "Email address is already registered." });
            }
            return res.status(500).json({ error: err.message });
          }
          
          const userId = this.lastID;
          // Seed initial welcome message from Stripe
          const msgQuery = "INSERT INTO messages (user_id, chat_partner, sender, text, timestamp) VALUES (?, ?, ?, ?, ?)";
          const welcomeText = "Hello! I am Sarah Chen, Lead Recruiter at Stripe. We really liked your profile strength. Are you available for a brief tech round next week?";
          db.run(msgQuery, [userId, "Stripe", "recruiter", welcomeText, new Date().toISOString()]);

          const token = jwt.sign({ id: userId, email: email.toLowerCase() }, JWT_SECRET, { expiresIn: '7d' });
          return res.status(201).json({ token, name: resolvedName, email: email.toLowerCase() });
        }
      );
    }
  });
});

// Auth Register
app.post('/api/auth/register', authRateLimiter, (req, res) => {
  const { name, email, password } = req.body;
  if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string' || !name.trim() || !email.trim() || password.length < 6) {
    return res.status(400).json({ error: "Valid name, email, and password (min 6 chars) are required." });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const cleanName = name.trim();
  const salt = bcrypt.genSaltSync(10);
  const hash = bcrypt.hashSync(password, salt);

  const query = "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)";
  db.run(query, [cleanName, normalizedEmail, hash], function(err) {
    if (err) {
      if (err.message.includes("UNIQUE")) {
        return res.status(400).json({ error: "Email address is already registered." });
      }
      return res.status(500).json({ error: "Registration failed." });
    }
    
    // Seed initial welcome messages from Sarah at Stripe
    const userId = this.lastID;
    const msgQuery = "INSERT INTO messages (user_id, chat_partner, sender, text, timestamp) VALUES (?, ?, ?, ?, ?)";
    const welcomeText = `Hello ${cleanName}! I am Sarah Chen, Lead Recruiter at Stripe. Welcome to HiredUp!`;
    db.run(msgQuery, [userId, "Stripe", "recruiter", welcomeText, new Date().toISOString()]);

    const token = jwt.sign({ id: userId, email: normalizedEmail, isCompany: false }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, name: cleanName, email: normalizedEmail });
  });
});

// Auth Login
app.post('/api/auth/login', authRateLimiter, (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const query = "SELECT * FROM users WHERE email = ?";
  db.get(query, [normalizedEmail], (err, user) => {
    if (err) return res.status(500).json({ error: "Login failed." });
    if (!user) return res.status(400).json({ error: "Incorrect credentials or account not found." });

    const passwordIsValid = bcrypt.compareSync(password, user.password_hash);
    if (!passwordIsValid) return res.status(400).json({ error: "Incorrect credentials or account not found." });

    const token = jwt.sign({ id: user.id, email: user.email, isCompany: false }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, name: user.name, email: user.email });
  });
});

// Profile - Retrieve
app.get('/api/profile', authenticateToken, (req, res) => {
  db.get("SELECT id, name, email, strength, gpa, bio, school, degree, grad_year, skills, applied_count, offers_count, resume_filename, theme FROM users WHERE id = ?", [req.user.id], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(404).json({ error: "Profile not found." });

    user.skills = JSON.parse(user.skills || '[]');
    res.json(user);
  });
});

// Profile - Update details
app.put('/api/profile', authenticateToken, (req, res) => {
  const { name, gpa, bio, school, degree, grad_year, skills, resume_filename, theme, strength } = req.body;
  
  const query = `
    UPDATE users SET 
      name = COALESCE(?, name),
      gpa = COALESCE(?, gpa),
      bio = COALESCE(?, bio),
      school = COALESCE(?, school),
      degree = COALESCE(?, degree),
      grad_year = COALESCE(?, grad_year),
      skills = COALESCE(?, skills),
      resume_filename = COALESCE(?, resume_filename),
      theme = COALESCE(?, theme),
      strength = COALESCE(?, strength)
    WHERE id = ?
  `;

  const skillsStr = skills ? JSON.stringify(skills) : null;
  db.run(query, [name, gpa, bio, school, degree, grad_year, skillsStr, resume_filename, theme, strength, req.user.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Profile updated successfully." });
  });
});

// Get all jobs
app.get('/api/jobs', (req, res) => {
  db.all("SELECT * FROM jobs", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    
    // Parse JSON columns
    const parsedRows = rows.map(r => ({
      ...r,
      requirements: JSON.parse(r.requirements || '[]'),
      skills: JSON.parse(r.skills || '[]'),
      screening_questions: JSON.parse(r.screening_questions || '[]'),
      is_remote: r.is_remote === 1
    }));
    
    res.json(parsedRows);
  });
});

// Get job by ID
app.get('/api/jobs/:id', (req, res) => {
  db.get("SELECT * FROM jobs WHERE id = ?", [req.params.id], (err, job) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!job) return res.status(404).json({ error: "Job listing not found." });

    job.requirements = JSON.parse(job.requirements || '[]');
    job.skills = JSON.parse(job.skills || '[]');
    job.screening_questions = JSON.parse(job.screening_questions || '[]');
    job.is_remote = job.is_remote === 1;

    res.json(job);
  });
});

// Quick add a job listing (requires authenticated company account)
app.post('/api/jobs/quick-add', authenticateCompany, (req, res) => {
  const { role, location, salary, category, type, level, about } = req.body;
  if (typeof role !== 'string' || typeof location !== 'string' || typeof salary !== 'string' || !role.trim() || !location.trim() || !salary.trim()) {
    return res.status(400).json({ error: "Job Role, Location, and Salary are required." });
  }

  const companyName = req.company.name;
  const stmt = `INSERT INTO jobs (company, role, category, type, location, is_remote, compensation, deadline, level, about, requirements, skills, screening_questions, company_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

  const categoryVal = typeof category === 'string' && category.trim() ? category.trim() : "Engineering";
  const typeVal = typeof type === 'string' && type.trim() ? type.trim() : "Full-time";
  const levelVal = typeof level === 'string' && level.trim() ? level.trim() : "Entry";
  const isRemoteVal = location.toLowerCase().includes('remote') ? 1 : 0;
  const deadlineVal = "Dec 31, 2026";
  const aboutVal = (typeof about === 'string' && about.trim()) ? about.trim() : `${companyName} is looking for a talented ${role} to join our team in ${location}.`;
  const requirementsVal = JSON.stringify([
    `Experience as a ${role} or similar role.`,
    "Strong communication and collaborative skills.",
    "Ability to work in a fast-paced environment."
  ]);
  const skillsVal = JSON.stringify([role.trim().split(' ')[0] || "React", "Collaboration"]);
  const screeningVal = JSON.stringify(["Why are you interested in this role?"]);

  db.run(stmt, [
    companyName,
    role.trim(),
    categoryVal,
    typeVal,
    location.trim(),
    isRemoteVal,
    salary.trim(),
    deadlineVal,
    levelVal,
    aboutVal,
    requirementsVal,
    skillsVal,
    screeningVal,
    req.company.id
  ], function(jobErr) {
    if (jobErr) return res.status(500).json({ error: "Could not add job listing." });
    res.status(201).json({ id: this.lastID, message: "Job added successfully!", companyId: req.company.id });
  });
});


// Get user applications
app.get('/api/applications', authenticateToken, (req, res) => {
  const query = `
    SELECT a.id, a.job_id, a.status, a.cover_letter, a.date_applied, j.company, j.role, j.category, j.compensation, j.type
    FROM applications a
    JOIN jobs j ON a.job_id = j.id
    WHERE a.user_id = ?
    ORDER BY a.id DESC
  `;
  db.all(query, [req.user.id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Submit a new application
app.post('/api/applications', authenticateToken, (req, res) => {
  const { jobId, coverLetter } = req.body;
  if (!jobId) return res.status(400).json({ error: "Job ID required." });

  // Check if already applied
  db.get("SELECT id FROM applications WHERE user_id = ? AND job_id = ?", [req.user.id, jobId], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row) return res.status(400).json({ error: "Application already submitted for this role." });

    const query = "INSERT INTO applications (user_id, job_id, cover_letter, date_applied) VALUES (?, ?, ?, ?)";
    const dateStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    
    db.run(query, [req.user.id, jobId, coverLetter || '', dateStr], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      
      const appID = this.lastID;
      // Increment user profile application counter
      db.run("UPDATE users SET applied_count = applied_count + 1 WHERE id = ?", [req.user.id]);

      // Fetch job details for Recruiter Bot response trigger
      db.get("SELECT company, role FROM jobs WHERE id = ?", [jobId], (err, job) => {
        if (job) {
          // Trigger Recruiter Chat responses simulation after 5 seconds
          setTimeout(() => {
            const recruiterText = `Hi! Thanks for submitting your application for the ${job.role} position at ${job.company}. Our engineering team is currently scanning your resume. Are you available for a chat next week?`;
            db.run("INSERT INTO messages (user_id, chat_partner, sender, text, timestamp) VALUES (?, ?, ?, ?, ?)",
              [req.user.id, job.company, 'recruiter', recruiterText, new Date().toISOString()]);
          }, 5000);
        }
      });

      res.status(201).json({ id: appID, message: "Application submitted successfully." });
    });
  });
});

// Update application status (Kanban board movements)
app.put('/api/applications/:id', authenticateToken, (req, res) => {
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: "Application status required." });

  db.run("UPDATE applications SET status = ? WHERE id = ? AND user_id = ?", [status, req.params.id, req.user.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    
    // If offer is received, increment offers count
    if (status === 'Offer') {
      db.run("UPDATE users SET offers_count = offers_count + 1 WHERE id = ?", [req.user.id]);
    }
    
    res.json({ message: "Application pipeline stage updated." });
  });
});

// Get Bookmarked Saved jobs
app.get('/api/saved-jobs', authenticateToken, (req, res) => {
  const query = `
    SELECT s.id, s.notes, j.id as job_id, j.company, j.role, j.compensation, j.deadline, j.location, j.type
    FROM saved_jobs s
    JOIN jobs j ON s.job_id = j.id
    WHERE s.user_id = ?
  `;
  db.all(query, [req.user.id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Bookmark job or edit notes
app.post('/api/saved-jobs', authenticateToken, (req, res) => {
  const { jobId, notes } = req.body;
  if (!jobId) return res.status(400).json({ error: "Job ID required." });

  const query = `
    INSERT INTO saved_jobs (user_id, job_id, notes) VALUES (?, ?, ?)
    ON CONFLICT(user_id, job_id) DO UPDATE SET notes = COALESCE(?, notes)
  `;
  db.run(query, [req.user.id, jobId, notes || '', notes || ''], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Job bookmark state saved." });
  });
});

// Remove Bookmark
app.delete('/api/saved-jobs/:jobId', authenticateToken, (req, res) => {
  db.run("DELETE FROM saved_jobs WHERE user_id = ? AND job_id = ?", [req.user.id, req.params.jobId], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Job bookmark removed." });
  });
});

// Get chat dialogue with recruiter
app.get('/api/messages/:company', authenticateToken, (req, res) => {
  db.all("SELECT * FROM messages WHERE user_id = ? AND chat_partner = ? ORDER BY id ASC", [req.user.id, req.params.company], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Send message to recruiter chatbot
app.post('/api/messages/:company', authenticateToken, (req, res) => {
  const { text } = req.body;
  const company = req.params.company;

  if (!text) return res.status(400).json({ error: "Message text is empty." });

  // Save user bubble
  db.run("INSERT INTO messages (user_id, chat_partner, sender, text, timestamp) VALUES (?, ?, ?, ?, ?)",
    [req.user.id, company, 'user', text, new Date().toISOString()], function(err) {
      if (err) return res.status(500).json({ error: err.message });

      // Simulated chatbot reply responses
      setTimeout(() => {
        const responses = {
          Stripe: "Got your query! We have logged your slot references. Sarah here will confirm the interview link shortly.",
          Figma: "Hey Alex, thanks for follow up. Discussing your Figma layout links with the design committee today. Talk soon!",
          Notion: "Perfect. We are hosting Node.js and scaling QA sessions. Prepare indices complexity discussions.",
          Spotify: "Sounds awesome. The data recommendations squad will coordinate details directly."
        };
        const recruiterText = responses[company] || "Got it. I've sent this information to the core hiring group. Talk soon!";
        
        db.run("INSERT INTO messages (user_id, chat_partner, sender, text, timestamp) VALUES (?, ?, ?, ?, ?)",
          [req.user.id, company, 'recruiter', recruiterText, new Date().toISOString()]);
      }, 1500);

      res.status(201).json({ message: "Message sent." });
    });
});

// Support Tickets Desk
app.post('/api/tickets', authenticateToken, (req, res) => {
  const { subject, category, message } = req.body;
  if (!subject || !message) return res.status(400).json({ error: "Subject and message body required." });

  db.run("INSERT INTO tickets (user_id, subject, category, message) VALUES (?, ?, ?, ?)",
    [req.user.id, subject, category || 'general', message], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ id: this.lastID, message: "Ticket submitted successfully." });
    });
});

app.get('/api/tickets', authenticateToken, (req, res) => {
  db.all("SELECT * FROM tickets WHERE user_id = ? ORDER BY id DESC", [req.user.id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// ============================================================
// --- COMPANY PORTAL API ENDPOINTS ---
// ============================================================

// Company JWT verification middleware
function authenticateCompany(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: "Company access token required." });
  jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }, (err, company) => {
    if (err) return res.status(403).json({ error: "Invalid or expired company session token." });
    if (!company.isCompany) return res.status(403).json({ error: "Access denied. Not a company account." });
    req.company = company;
    next();
  });
}

// Company Register
app.post('/api/company/register', authRateLimiter, (req, res) => {
  const { name, email, password, industry, size, description, website } = req.body;
  if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string' || !name.trim() || !email.trim() || password.length < 6) {
    return res.status(400).json({ error: "Company name, valid email, and password (min 6 chars) are required." });
  }
  const cleanName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  const logoInitial = cleanName.charAt(0).toUpperCase();
  const salt = bcrypt.genSaltSync(10);
  const hash = bcrypt.hashSync(password, salt);
  db.run(
    "INSERT INTO companies (name, email, password_hash, industry, size, description, logo_initial, website) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [cleanName, normalizedEmail, hash, industry || '', size || '', description || '', logoInitial, website || ''],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(400).json({ error: "A company account with this email already exists." });
        }
        return res.status(500).json({ error: "Company registration failed." });
      }
      const token = jwt.sign({ id: this.lastID, email: normalizedEmail, name: cleanName, isCompany: true }, JWT_SECRET, { expiresIn: '7d' });
      res.status(201).json({ token, name: cleanName, email: normalizedEmail });
    }
  );
});

// Company Login
app.post('/api/company/login', authRateLimiter, (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }
  db.get("SELECT * FROM companies WHERE email = ?", [email.trim().toLowerCase()], (err, company) => {
    if (err) return res.status(500).json({ error: "Login failed." });
    if (!company) return res.status(400).json({ error: "Incorrect credentials or company account not found." });
    const valid = bcrypt.compareSync(password, company.password_hash);
    if (!valid) return res.status(400).json({ error: "Incorrect credentials or company account not found." });
    const token = jwt.sign({ id: company.id, email: company.email, name: company.name, isCompany: true }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, name: company.name, email: company.email });
  });
});

// Company Profile - Get
app.get('/api/company/profile', authenticateCompany, (req, res) => {
  db.get("SELECT id, name, email, industry, size, description, logo_initial, website, created_at FROM companies WHERE id = ?", [req.company.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: "Company profile not found." });
    res.json(row);
  });
});

// Company Profile - Update
app.put('/api/company/profile', authenticateCompany, (req, res) => {
  const { name, industry, size, description, website } = req.body;
  db.run(
    `UPDATE companies SET name = COALESCE(?, name), industry = COALESCE(?, industry),
     size = COALESCE(?, size), description = COALESCE(?, description), website = COALESCE(?, website)
     WHERE id = ?`,
    [name, industry, size, description, website, req.company.id],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Company profile updated." });
    }
  );
});

// Company — Get all jobs posted by this company
app.get('/api/company/jobs', authenticateCompany, (req, res) => {
  db.all("SELECT * FROM jobs WHERE company_id = ? ORDER BY id DESC", [req.company.id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    const parsed = rows.map(r => ({
      ...r,
      requirements: JSON.parse(r.requirements || '[]'),
      skills: JSON.parse(r.skills || '[]'),
      screening_questions: JSON.parse(r.screening_questions || '[]'),
      is_remote: r.is_remote === 1
    }));
    res.json(parsed);
  });
});

// Company — Post a new job listing
app.post('/api/company/jobs', authenticateCompany, (req, res) => {
  const { role, category, type, location, is_remote, compensation, deadline, level, about, requirements, skills, screening_questions } = req.body;
  if (!role || !category || !type || !location || !compensation || !deadline || !level || !about) {
    return res.status(400).json({ error: "All core job fields are required." });
  }
  const stmt = `INSERT INTO jobs (company, role, category, type, location, is_remote, compensation, deadline, level, about, requirements, skills, screening_questions, company_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
  db.run(stmt,
    [
      req.company.name,
      role, category, type, location,
      is_remote ? 1 : 0,
      compensation, deadline, level, about,
      JSON.stringify(requirements || []),
      JSON.stringify(skills || []),
      JSON.stringify(screening_questions || []),
      req.company.id
    ],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ id: this.lastID, message: "Job listing posted successfully." });
    }
  );
});

// Company — Edit an existing job listing
app.put('/api/company/jobs/:id', authenticateCompany, (req, res) => {
  const { role, category, type, location, is_remote, compensation, deadline, level, about, requirements, skills, screening_questions } = req.body;
  // Verify ownership
  db.get("SELECT id FROM jobs WHERE id = ? AND company_id = ?", [req.params.id, req.company.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(403).json({ error: "Job not found or not owned by your company." });
    const stmt = `UPDATE jobs SET
      role = COALESCE(?, role), category = COALESCE(?, category), type = COALESCE(?, type),
      location = COALESCE(?, location), is_remote = COALESCE(?, is_remote),
      compensation = COALESCE(?, compensation), deadline = COALESCE(?, deadline),
      level = COALESCE(?, level), about = COALESCE(?, about),
      requirements = COALESCE(?, requirements), skills = COALESCE(?, skills),
      screening_questions = COALESCE(?, screening_questions)
      WHERE id = ?`;
    db.run(stmt,
      [
        role, category, type, location,
        is_remote !== undefined ? (is_remote ? 1 : 0) : null,
        compensation, deadline, level, about,
        requirements ? JSON.stringify(requirements) : null,
        skills ? JSON.stringify(skills) : null,
        screening_questions ? JSON.stringify(screening_questions) : null,
        req.params.id
      ],
      function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Job listing updated successfully." });
      }
    );
  });
});

// Company — Delete a job listing
app.delete('/api/company/jobs/:id', authenticateCompany, (req, res) => {
  db.get("SELECT id FROM jobs WHERE id = ? AND company_id = ?", [req.params.id, req.company.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(403).json({ error: "Job not found or not owned by your company." });
    db.run("DELETE FROM jobs WHERE id = ?", [req.params.id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Job listing deleted." });
    });
  });
});

// Company — Get all applicants for a specific job
app.get('/api/company/jobs/:id/applicants', authenticateCompany, (req, res) => {
  // Verify ownership
  db.get("SELECT id FROM jobs WHERE id = ? AND company_id = ?", [req.params.id, req.company.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(403).json({ error: "Job not found or not owned by your company." });
    const query = `
      SELECT a.id, a.status, a.cover_letter, a.date_applied,
             u.name, u.email, u.gpa, u.school, u.degree, u.bio, u.skills, u.strength, u.resume_filename
      FROM applications a
      JOIN users u ON a.user_id = u.id
      WHERE a.job_id = ?
      ORDER BY a.id DESC
    `;
    db.all(query, [req.params.id], (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      const parsed = rows.map(r => ({ ...r, skills: JSON.parse(r.skills || '[]') }));
      res.json(parsed);
    });
  });
});

// Company — Update applicant status
app.put('/api/company/applicants/:appId', authenticateCompany, (req, res) => {
  const { status, jobId } = req.body;
  if (!status || !jobId) return res.status(400).json({ error: "Status and jobId required." });
  // Verify company owns this job
  db.get("SELECT id FROM jobs WHERE id = ? AND company_id = ?", [jobId, req.company.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(403).json({ error: "Unauthorized." });
    db.run("UPDATE applications SET status = ? WHERE id = ? AND job_id = ?",
      [status, req.params.appId, jobId],
      function(err) {
        if (err) return res.status(500).json({ error: err.message });
        // If offer is given, increment user's offer count
        if (status === 'Offer') {
          db.get("SELECT user_id FROM applications WHERE id = ?", [req.params.appId], (e, app) => {
            if (app) db.run("UPDATE users SET offers_count = offers_count + 1 WHERE id = ?", [app.user_id]);
          });
        }
        res.json({ message: "Applicant status updated." });
      }
    );
  });
});

// Serve strictly allowlisted static frontend assets (blocks .env, .sqlite, backend/)
app.get('/', (req, res) => {
  res.sendFile(path.join(ROOT_DIR, 'index.html'));
});

app.get('/company-portal', (req, res) => {
  res.sendFile(path.join(ROOT_DIR, 'company-portal.html'));
});

app.get('/:asset', (req, res, next) => {
  const fileName = req.params.asset;
  if (PUBLIC_FRONTEND_FILES.has(fileName)) {
    return res.sendFile(path.join(ROOT_DIR, fileName));
  }
  return next();
});

// Start API + Web Server Listening
app.listen(PORT, () => {
  console.log(`HiredUp Server listening on port: ${PORT}`);
});
