/* ==========================================================================
   HIREDUP JOB APP - APPLICATION LOGIC & STATE (VANILLA JS - EXPANDED)
   ========================================================================== */

function getApiBaseUrl() {
  const saved = localStorage.getItem('hiredup_api_url');
  if (saved) return saved.replace(/\/+$/, '');
  const isCapacitorNative = Boolean(
    window.Capacitor &&
    typeof window.Capacitor.isNativePlatform === 'function' &&
    window.Capacitor.isNativePlatform()
  );
  if (isCapacitorNative) return 'https://ppd-website.onrender.com/api';
  if (window.location && window.location.protocol && window.location.protocol.startsWith('http')) {
    return `${window.location.origin}/api`;
  }
  return 'https://ppd-website.onrender.com/api';
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  if (typeof AbortController === 'undefined') {
    return fetch(url, options);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// --- 1. APPLICATION DATA STORE & DATA SCHEMAS ---

// Active Job Directory
const jobOpportunities = [
  {
    id: 1,
    company: "Stripe",
    role: "Software Engineering Intern",
    category: "Engineering",
    type: "Internship",
    location: "Bengaluru, Karnataka",
    isRemote: false,
    compensation: "₹85,000/mo",
    matchScore: 96,
    posted: "2 days ago",
    deadline: "Jul 15, 2026",
    level: "Entry",
    logoClass: "logo-stripe",
    logoLetter: "S",
    about: "Stripe is building the economic infrastructure for the internet. Millions of companies—from the world’s largest enterprises to the most ambitious startups—use Stripe to accept payments, grow their revenue, and accelerate new business opportunities.",
    requirements: [
      "Currently pursuing a Bachelor's or Master's degree in Computer Science, Software Engineering, or related field.",
      "Experience with programming languages such as Python, Ruby, Java, or JavaScript.",
      "Familiarity with web technologies, database design, and API design principles."
    ],
    skills: ["React", "Python", "APIs", "Distributed Systems"],
    screeningQuestions: [
      "What is your GPA?",
      "Do you have React or Python experience? (Yes/No)"
    ]
  },
  {
    id: 2,
    company: "Figma",
    role: "Product Design Intern",
    category: "Design",
    type: "Internship",
    location: "Pune, Maharashtra",
    isRemote: false,
    compensation: "₹72,000/mo",
    matchScore: 91,
    posted: "2 days ago",
    deadline: "Jul 20, 2026",
    level: "Entry",
    logoClass: "logo-figma",
    logoLetter: "F",
    about: "Figma is a design platform for teams who build products together. We help teams collaborate visually and design together in real-time. As an intern, you will contribute directly to user-facing features and improve design systems.",
    requirements: [
      "Currently enrolled in a design program or self-taught designer with a strong portfolio.",
      "Experience with Figma, prototyping, and user testing.",
      "Understanding of interaction design principles and micro-animations."
    ],
    skills: ["Figma", "UI Design", "Prototyping", "UX Research"],
    screeningQuestions: [
      "Link to your Figma portfolio:",
      "How many months of Figma experience do you have?"
    ]
  },
  {
    id: 3,
    company: "Linear",
    role: "Frontend Engineer",
    category: "Engineering",
    type: "Part-time",
    location: "Remote (India)",
    isRemote: true,
    compensation: "₹450/hr",
    matchScore: 94,
    posted: "1 day ago",
    deadline: "Jul 25, 2026",
    level: "Intermediate",
    logoClass: "logo-linear",
    logoLetter: "L",
    about: "Linear helps software teams streamline projects, tasks, and bug tracking. It's built for high performance, keyboard shortcuts, and premium aesthetics. You will work on optimizing client-side performance.",
    requirements: [
      "Strong JavaScript and TypeScript foundation with hands-on React experience.",
      "Passion for crafting pixel-perfect, responsive web interfaces.",
      "Excellent understanding of layout, CSS performance, and DOM structures."
    ],
    skills: ["React", "TypeScript", "CSS Layout", "Client State"],
    screeningQuestions: [
      "How many hours a week can you dedicate?",
      "Link to your Github profile:"
    ]
  },
  {
    id: 4,
    company: "Notion",
    role: "Backend Engineering Intern",
    category: "Engineering",
    type: "Internship",
    location: "Remote (India)",
    isRemote: true,
    compensation: "₹76,000/mo",
    matchScore: 90,
    posted: "3 days ago",
    deadline: "Jul 30, 2026",
    level: "Entry",
    logoClass: "logo-notion",
    logoLetter: "N",
    about: "Notion is the all-in-one workspace for notes, tasks, wikis, and databases. We are looking for an intern to work on database scalability, indexing, and offline sync strategies.",
    requirements: [
      "Pursuing a degree in Computer Science or related engineering discipline.",
      "Familiarity with Node.js, SQL, Redis, and cloud infrastructure (AWS).",
      "Interest in building high-throughput services and caching systems."
    ],
    skills: ["Node.js", "SQL", "Redis", "Distributed Systems"],
    screeningQuestions: [
      "Do you have SQL and Node.js database indexation knowledge? (Yes/No)"
    ]
  },
  {
    id: 5,
    company: "Spotify",
    role: "Data Science Intern",
    category: "Data",
    type: "Internship",
    location: "Mumbai, Maharashtra",
    isRemote: false,
    compensation: "₹78,000/mo",
    matchScore: 88,
    posted: "4 days ago",
    deadline: "Jun 30, 2026",
    level: "Entry",
    logoClass: "logo-spotify",
    logoLetter: "S",
    about: "Join the music recommendation team at Spotify. You will work on user behavior datasets, training recommendations systems, and running A/B testing frameworks for playlist discovery features.",
    requirements: [
      "Pursuing a degree in Statistics, Data Science, Mathematics, or similar quantitative field.",
      "Proficient in Python (Pandas, Scikit-learn) or R, and SQL.",
      "Familiarity with machine learning frameworks and statistical analysis."
    ],
    skills: ["Python", "SQL", "Machine Learning", "A/B Testing"],
    screeningQuestions: [
      "Expected Graduation Month/Year:",
      "Are you familiar with scikit-learn models? (Yes/No)"
    ]
  },
  {
    id: 6,
    company: "HubSpot",
    role: "Marketing Co-op",
    category: "Marketing",
    type: "Co-op",
    location: "Hyderabad, Telangana",
    isRemote: false,
    compensation: "₹42,000/mo",
    matchScore: 82,
    posted: "1 week ago",
    deadline: "Aug 1, 2026",
    level: "Entry",
    logoClass: "logo-hubspot",
    logoLetter: "H",
    about: "HubSpot provides inbound marketing, sales, and customer service tools. You will support lead generation, content syndication, analytics reporting, and email campaign design templates.",
    requirements: [
      "Enrolled in a Business, Marketing, or Communications degree program.",
      "Experience with SEO tools, Google Analytics, and content writing.",
      "Creative mindset with strong organization and presentation skills."
    ],
    skills: ["SEO", "Content Marketing", "Analytics", "Email Campaigns"],
    screeningQuestions: [
      "Do you have Google Analytics experience?"
    ]
  },
  {
    id: 7,
    company: "Goldman Sachs",
    role: "Finance Analyst Intern",
    category: "Finance",
    type: "Internship",
    location: "Bengaluru, Karnataka",
    isRemote: false,
    compensation: "₹95,000/mo",
    matchScore: 79,
    posted: "5 days ago",
    deadline: "Jun 20, 2026",
    level: "Entry",
    logoClass: "logo-goldman",
    logoLetter: "G",
    about: "Goldman Sachs Analyst Program provides deep immersion into investment banking workflows. You will perform company valuations, model mergers, and construct industry analysis slides.",
    requirements: [
      "Pursuing a degree in Finance, Economics, Accounting, or Mathematics.",
      "Strong analytical skills with expert-level proficiency in Microsoft Excel.",
      "Ability to thrive under pressure in a fast-paced work environment."
    ],
    skills: ["Financial Modeling", "Valuation", "Excel", "Data Analysis"],
    screeningQuestions: [
      "Do you have Financial Modeling Excel certification? (Yes/No)"
    ]
  },
  {
    id: 8,
    company: "Airbnb",
    role: "UX Research Intern",
    category: "Design",
    type: "Internship",
    location: "Delhi NCR",
    isRemote: false,
    compensation: "₹68,000/mo",
    matchScore: 85,
    posted: "3 days ago",
    deadline: "Jul 10, 2026",
    level: "Entry",
    logoClass: "logo-airbnb",
    logoLetter: "A",
    about: "Airbnb connects travelers with home hosts worldwide. You will lead field interviews, synthesize user feedback, compile journey maps, and collaborate on accessibility improvements.",
    requirements: [
      "Enrolled in Cognitive Science, HCI, UX Design, or Sociology.",
      "Experience conducting structured interviews and thematic analyses.",
      "Excellent narrative communication and slide creation skills."
    ],
    skills: ["User Interviews", "HCI", "Persona Creation", "Accessibility"],
    screeningQuestions: [
      "Tell us about a user research project you led:"
    ]
  },
  {
    id: 9,
    company: "Swiggy",
    role: "Product Manager Intern",
    category: "Design",
    type: "Internship",
    location: "Bengaluru, Karnataka",
    isRemote: false,
    compensation: "₹65,000/mo",
    matchScore: 92,
    posted: "Just now",
    deadline: "Jul 31, 2026",
    level: "Entry",
    logoClass: "logo-swiggy",
    logoLetter: "S",
    about: "Swiggy is India's leading on-demand delivery platform. As a Product Manager Intern, you will work on improving user engagement and food delivery flows.",
    requirements: [
      "Pursuing MBA or Bachelor's in CS/Design with strong analytical thinking.",
      "Familiarity with product wireframing and user journey maps.",
      "Prior startup or leadership experience is a plus."
    ],
    skills: ["Figma", "Data Analysis", "A/B Testing", "Wireframing"],
    screeningQuestions: [
      "Are you currently pursuing an MBA? (Yes/No)"
    ]
  },
  {
    id: 10,
    company: "Tata Consultancy Services",
    role: "Software Engineer",
    category: "Engineering",
    type: "Full-time",
    location: "Pune, Maharashtra",
    isRemote: false,
    compensation: "₹55,000/mo",
    matchScore: 84,
    posted: "1 day ago",
    deadline: "Aug 15, 2026",
    level: "Intermediate",
    logoClass: "logo-tcs",
    logoLetter: "T",
    about: "TCS is a global leader in IT services, consulting, and solutions. Join our development division to work on scalable cloud architectures.",
    requirements: [
      "Bachelor's degree in Engineering, CS, or IT.",
      "Proficiency in Java, SQL, and REST APIs.",
      "Strong problem-solving and communication skills."
    ],
    skills: ["SQL", "Java", "REST APIs", "Git"],
    screeningQuestions: [
      "Years of professional software engineering experience:"
    ]
  },
  {
    id: 11,
    company: "Razorpay",
    role: "Frontend Developer",
    category: "Engineering",
    type: "Full-time",
    location: "Bengaluru, Karnataka",
    isRemote: false,
    compensation: "₹95,000/mo",
    matchScore: 95,
    posted: "3 days ago",
    deadline: "Aug 10, 2026",
    level: "Intermediate",
    logoClass: "logo-razorpay",
    logoLetter: "R",
    about: "Razorpay is the leading payments solution provider in India. Work on building the next generation of seamless payment checkout experiences for merchants.",
    requirements: [
      "Proficiency in React, TypeScript, and CSS layouts.",
      "Experience optimizing client-side rendering and web performance.",
      "Strong passion for UI aesthetics and details."
    ],
    skills: ["React", "TypeScript", "CSS Layout", "Git"],
    screeningQuestions: [
      "Describe your React and frontend performance optimizations:"
    ]
  }
];

// Companies cultural dataset profiles
const companiesProfiles = [
  {
    name: "Stripe",
    size: "5000+ employees",
    hq: "San Francisco, USA & Dublin, Ireland",
    industry: "Financial Services / Tech Infrastructure",
    description: "Stripe builds APIs that developer teams utilize to accept online payments. Known for rigorous coding standards, detailed documentation culture, and beautiful design patterns.",
    reviews: [
      { author: "Engineering Intern", rating: 5, text: "High autonomy, excellent mentorship, and you get to push code directly to production on day one." },
      { author: "Product Designer", rating: 4, text: "Extremely high standards for typography and layout. Great compensation, but work can be intense." }
    ]
  },
  {
    name: "Figma",
    size: "1500+ employees",
    hq: "San Francisco, USA",
    industry: "Design Systems & Collaboration Tools",
    description: "Figma is the industry-standard UI design environment. Culturally creative, highly collaborative, and heavily values micro-animations and browser-performance enhancements.",
    reviews: [
      { author: "UX Design Intern", rating: 5, text: "Collaborating with leading design minds. Figma is product-centric and extremely supportive of interns." }
    ]
  },
  {
    name: "Linear",
    size: "50+ employees",
    hq: "Remote First",
    industry: "Product Productivity Tools",
    description: "Linear builds project trackers for software builders. Known for high speed client performance, offline capabilities, keyboard-driven navigation, and minimalist design systems.",
    reviews: [
      { author: "Frontend Intern", rating: 5, text: "Tiny engineering team, so your contributions are massive. Remote work is highly disciplined." }
    ]
  },
  {
    name: "Notion",
    size: "800+ employees",
    hq: "San Francisco, USA",
    industry: "Knowledge Management & Collaboration",
    description: "Notion is the all-in-one workspace. Its culture is highly detail-oriented, merging engineering correctness with community feedback loops.",
    reviews: [
      { author: "Backend Engineer", rating: 4, text: "Fascinating database challenges dealing with offline sync. Smart coworkers, but rapid growth means changing roadmap directions." }
    ]
  }
];

// Default User Profile
const defaultUserProfile = {
  name: "Alex Kim",
  strength: 82,
  hasUploadedResume: false,
  gpa: 3.8,
  appliedCount: 4,
  offersCount: 1,
  skills: ["React", "TypeScript", "Python", "SQL", "Figma", "Node.js", "Git", "REST APIs"],
  applications: [
    { id: 1, company: "Stripe", role: "SWE Intern", status: "Applied", statusClass: "badge-applied", matchScore: 96, dateApplied: "2 days ago" },
    { id: 2, company: "Figma", role: "Product Design Intern", status: "In Review", statusClass: "badge-inreview", matchScore: 91, dateApplied: "2 days ago" },
    { id: 5, company: "Spotify", role: "Data Science Intern", status: "Interview", statusClass: "badge-interview", matchScore: 88, dateApplied: "4 days ago" },
    { id: 7, company: "Goldman Sachs", role: "Finance Analyst Intern", status: "Offer", statusClass: "badge-offer", matchScore: 79, dateApplied: "5 days ago" }
  ],
  savedJobIds: [3, 7], // Linear, Goldman Sachs bookmarked
  savedJobsNotes: {
    3: "Need to review React client-state management optimizations.",
    7: "Goldman interview requires thorough investment bank valuation knowledge."
  },
  bio: "I am a passionate CS and design student looking to build beautiful, responsive user interfaces. I love working with React, CSS layouts, and building interactive web tools.",
  education: {
    school: "State University",
    degree: "B.S. in Computer Science",
    year: "2027",
    gpa: "3.8"
  },
  resumeFilename: "",
  theme: "blurple",
  notificationsEnabled: { email: true, chat: true, privacy: true },
  tickets: [],
  notifications: [
    { id: 101, text: "Sarah Chen from Stripe viewed your profile.", time: "1 hour ago", unread: true },
    { id: 102, text: "Your interview with Spotify recommendation team is scheduled for next Monday.", time: "1 day ago", unread: false }
  ],
  chats: {
    Stripe: [
      { sender: "recruiter", text: "Hello Alex! I am Sarah Chen, Lead Recruiter at Stripe. We really liked your profile strength and React skills. Are you available for a brief tech round next week?" },
      { sender: "user", text: "Hi Sarah! I'm very excited. Yes, I'm free on Mondays and Thursdays." }
    ],
    Figma: [
      { sender: "recruiter", text: "Hi Alex, Daniel here from product design. Awesome UX prototyping cases! We will reach out soon with next steps." }
    ]
  }
};

let userProfile = {};

// Load Profile from Local Storage or Load defaults
function initProfileState() {
  const localData = localStorage.getItem('hiredup_user_profile_cache');
  if (localData) {
    try {
      userProfile = JSON.parse(localData);
      // Ensure all properties are fully defaulted to prevent errors for new mock accounts
      if (!userProfile.name) userProfile.name = "Alex Kim";
      if (!userProfile.email) userProfile.email = "alex@hiredup.io";
      if (!userProfile.skills) userProfile.skills = [...defaultUserProfile.skills];
      if (typeof userProfile.strength === 'undefined') userProfile.strength = 82;
      if (typeof userProfile.gpa === 'undefined') userProfile.gpa = 3.8;
      if (!Array.isArray(userProfile.savedJobIds)) {
        userProfile.savedJobIds = [];
      }
      if (!userProfile.savedJobsNotes) {
        userProfile.savedJobsNotes = {};
      }
      if (!userProfile.tickets) userProfile.tickets = [];
      if (!userProfile.notifications) userProfile.notifications = [];
      if (!userProfile.chats) userProfile.chats = {};
      if (!userProfile.applications) userProfile.applications = [];
      if (!userProfile.bio) userProfile.bio = defaultUserProfile.bio;
      if (!userProfile.education) userProfile.education = { ...defaultUserProfile.education };
    } catch (e) {
      console.error("Failed to parse cache profile, loading default", e);
      userProfile = JSON.parse(JSON.stringify(defaultUserProfile));
    }
  } else {
    userProfile = JSON.parse(JSON.stringify(defaultUserProfile));
    saveUserProfileState();
  }
}

function saveUserProfileState() {
  localStorage.setItem('hiredup_user_profile_cache', JSON.stringify(userProfile));
  const activeEmail = (userProfile.email || localStorage.getItem('hiredup_user') || '').trim().toLowerCase();
  if (activeEmail) {
    localStorage.setItem(`hiredup_profile_${activeEmail}`, JSON.stringify(userProfile));
  }
}

function getAuthHeaders() {
  const token = localStorage.getItem('hiredup_token');
  if (!token) return null;
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
}

async function syncProfileToBackend() {
  const headers = getAuthHeaders();
  if (!headers) return;
  try {
    await fetch(`${getApiBaseUrl()}/profile`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        name: userProfile.name,
        gpa: Number.isFinite(parseFloat(userProfile.gpa)) ? parseFloat(userProfile.gpa) : 0,
        bio: userProfile.bio || '',
        school: userProfile.education?.school || '',
        degree: userProfile.education?.degree || '',
        grad_year: userProfile.education?.year || '',
        skills: Array.isArray(userProfile.skills) ? userProfile.skills : [],
        resume_filename: userProfile.resumeFilename || '',
        theme: userProfile.theme || 'blurple',
        strength: userProfile.strength || 82
      })
    });
  } catch (err) {
    console.warn("Could not sync profile to backend:", err.message);
  }
}

async function syncStudentDataFromBackend() {
  const headers = getAuthHeaders();
  if (!headers) return;
  try {
    const [profRes, appsRes, savedRes] = await Promise.all([
      fetch(`${getApiBaseUrl()}/profile`, { headers }),
      fetch(`${getApiBaseUrl()}/applications`, { headers }),
      fetch(`${getApiBaseUrl()}/saved-jobs`, { headers })
    ]);

    if (profRes.ok) {
      const p = await profRes.json();
      if (p.name) userProfile.name = p.name;
      if (p.email) userProfile.email = p.email;
      if (typeof p.strength === 'number') userProfile.strength = p.strength;
      if (typeof p.gpa === 'number') userProfile.gpa = p.gpa;
      if (p.bio) userProfile.bio = p.bio;
      if (Array.isArray(p.skills) && p.skills.length > 0) userProfile.skills = p.skills;
      if (p.school || p.degree || p.grad_year) {
        userProfile.education = {
          school: p.school || userProfile.education?.school || '',
          degree: p.degree || userProfile.education?.degree || '',
          year: p.grad_year || userProfile.education?.year || '',
          gpa: p.gpa ? String(p.gpa) : (userProfile.education?.gpa || '')
        };
      }
      if (p.resume_filename) {
        userProfile.hasUploadedResume = true;
        userProfile.resumeFilename = p.resume_filename;
      }
      if (p.theme) userProfile.theme = p.theme;
    }

    if (appsRes.ok) {
      const apps = await appsRes.json();
      userProfile.applications = apps.map(a => {
        const matchedJob = jobOpportunities.find(j => (j.dbId || j.id) === a.job_id);
        const status = a.status || 'Applied';
        return {
          id: a.id,
          jobId: a.job_id,
          company: a.company,
          role: a.role,
          status,
          statusClass: `badge-${status.toLowerCase().replace(/\s+/g, '')}`,
          matchScore: matchedJob ? matchedJob.matchScore : 88,
          dateApplied: a.date_applied || 'Recently'
        };
      });
      userProfile.appliedCount = userProfile.applications.length;
      userProfile.offersCount = userProfile.applications.filter(a => a.status === 'Offer').length;
    }

    if (savedRes.ok) {
      const savedRows = await savedRes.json();
      const mappedIds = [];
      const mappedNotes = {};
      savedRows.forEach(s => {
        const matched = jobOpportunities.find(j => (j.dbId || j.id) === s.job_id);
        const localId = matched ? matched.id : (s.job_id + 100);
        mappedIds.push(localId);
        if (s.notes) mappedNotes[localId] = s.notes;
      });
      userProfile.savedJobIds = mappedIds;
      userProfile.savedJobsNotes = mappedNotes;
    }

    saveUserProfileState();
    updateDOMUserIdentity();
    renderAll();
  } catch (err) {
    console.warn("Could not sync student data from backend:", err.message);
  }
}

// Fetch all jobs from backend API and merge them
async function loadJobsFromBackend() {
  try {
    const response = await fetchWithTimeout(`${getApiBaseUrl()}/jobs`, {}, 2500);
    if (response.ok) {
      const dbJobs = await response.json();
      dbJobs.forEach(dbJob => {
        // Avoid adding duplicate hardcoded jobs, while linking real SQLite dbId
        const existingJob = jobOpportunities.find(j => 
          j.company.toLowerCase() === dbJob.company.toLowerCase() && 
          j.role.toLowerCase() === dbJob.role.toLowerCase()
        );
        if (existingJob) {
          existingJob.dbId = dbJob.id;
        } else {
          const logoClasses = ['logo-stripe', 'logo-figma', 'logo-linear', 'logo-notion', 'logo-spotify', 'logo-hubspot', 'logo-airbnb'];
          const randomLogoClass = logoClasses[dbJob.id % logoClasses.length];
          const logoLetter = dbJob.company.charAt(0).toUpperCase();
          
          jobOpportunities.push({
            id: dbJob.id + 100, // Offset to absolutely guarantee no ID collisions with local array (1-11)
            dbId: dbJob.id,
            company: dbJob.company,
            role: dbJob.role,
            category: dbJob.category,
            type: dbJob.type,
            location: dbJob.location,
            isRemote: dbJob.is_remote === 1 || dbJob.is_remote === true,
            compensation: dbJob.compensation,
            matchScore: 85,
            posted: "Recently",
            deadline: dbJob.deadline,
            level: dbJob.level,
            logoClass: randomLogoClass,
            logoLetter: logoLetter,
            about: dbJob.about,
            requirements: Array.isArray(dbJob.requirements) ? dbJob.requirements : JSON.parse(dbJob.requirements || '[]'),
            skills: Array.isArray(dbJob.skills) ? dbJob.skills : JSON.parse(dbJob.skills || '[]'),
            screeningQuestions: Array.isArray(dbJob.screening_questions) ? dbJob.screening_questions : JSON.parse(dbJob.screening_questions || '[]')
          });

          const compExists = companiesProfiles.some(c => c.name.toLowerCase() === dbJob.company.toLowerCase());
          if (!compExists) {
            companiesProfiles.push({
              name: dbJob.company,
              size: "11-50 employees",
              hq: dbJob.location,
              industry: `${dbJob.category} / Tech`,
              description: dbJob.about || `${dbJob.company} is a registered company on HiredUp.`,
              reviews: []
            });
          }
        }
      });
      renderAll();
    }
  } catch (err) {
    console.warn("Offline fallback: using local mock jobs directory", err.message);
  } finally {
    // Merge jobs posted offline via Company Portal on this device
    try {
      const localPostedJobs = JSON.parse(localStorage.getItem('cp_local_jobs') || '[]');
      localPostedJobs.forEach((pj, idx) => {
        const exists = jobOpportunities.some(j =>
          j.company.toLowerCase() === (pj.company || '').toLowerCase() &&
          j.role.toLowerCase() === (pj.role || '').toLowerCase()
        );
        if (!exists) {
          const logoClasses = ['logo-stripe', 'logo-figma', 'logo-linear', 'logo-notion', 'logo-spotify', 'logo-hubspot', 'logo-airbnb'];
          jobOpportunities.unshift({
            id: Number(pj.id) || (Date.now() + idx),
            dbId: pj.id,
            company: pj.company || 'Employer',
            role: pj.role,
            category: pj.category || 'Engineering',
            type: pj.type || 'Internship',
            location: pj.location || 'Remote',
            isRemote: Boolean(pj.is_remote),
            compensation: pj.compensation || '',
            matchScore: 90,
            posted: "Recently",
            deadline: pj.deadline || 'Open',
            level: pj.level || 'Entry',
            logoClass: logoClasses[idx % logoClasses.length],
            logoLetter: (pj.company || 'E').charAt(0).toUpperCase(),
            about: pj.about || '',
            requirements: Array.isArray(pj.requirements) ? pj.requirements : [],
            skills: Array.isArray(pj.skills) ? pj.skills : [],
            screeningQuestions: Array.isArray(pj.screening_questions) ? pj.screening_questions : []
          });
        }
      });
      renderAll();
    } catch (e) {}
    await syncStudentDataFromBackend();
  }
}

// --- 2. THEME INITS ---
function initTheme() {
  const currentTheme = userProfile.theme || "blurple";
  document.body.className = "";
  if (currentTheme !== "blurple") {
    document.body.classList.add(`theme-${currentTheme}`);
  }
  
  // Highlight setting selector
  document.querySelectorAll('.theme-choice-btn').forEach(btn => {
    if (btn.dataset.theme === currentTheme) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

// --- 3. FILTER STATE STORE ---
const filters = {
  searchQuery: "",
  dashboardCategory: "All",
  dashboardType: "All",
  dashboardLevel: "All",
  exploreCategory: "All",
  exploreRemoteOnly: false,
  companyQuery: ""
};

// --- 4. DOM SELECTIONS ---
const pages = {
  home: document.getElementById('page-home'),
  explore: document.getElementById('page-explore'),
  saved: document.getElementById('page-saved'),
  companies: document.getElementById('page-companies'),
  prep: document.getElementById('page-prep'),
  messaging: document.getElementById('page-messaging'),
  analytics: document.getElementById('page-analytics'),
  negotiation: document.getElementById('page-negotiation'),
  profile: document.getElementById('page-profile'),
  settings: document.getElementById('page-settings'),
  feedback: document.getElementById('page-feedback'),
  details: document.getElementById('page-details')
};

const navTabs = document.querySelectorAll('.sidebar-nav .nav-link');
const sidebarNavEl = document.querySelector('.sidebar-nav');
const mobileDrawerToggle = document.getElementById('mobile-drawer-toggle');
const mobileSidebarBackdrop = document.getElementById('mobile-sidebar-backdrop');
const mobileTopbarProfileBtn = document.getElementById('mobile-topbar-profile-btn');
const mobileNavBtns = document.querySelectorAll('.mobile-nav-btn[data-tab]');
const mobileMoreBtn = document.getElementById('mobile-more-btn');
const mobileMoreBackdrop = document.getElementById('mobile-more-backdrop');
const mobileMoreClose = document.getElementById('mobile-more-close');
const mobileSheetItems = document.querySelectorAll('.mobile-sheet-item[data-tab]');
const searchInput = document.getElementById('search-input');
const searchClearBtn = document.getElementById('search-clear-btn');
const filterPanelToggle = document.getElementById('filter-panel-toggle');
const filterDropdown = document.getElementById('filter-dropdown');
const filterCategoriesTags = document.getElementById('filter-categories-tags');
const filterTypesTags = document.getElementById('filter-types-tags');
const filterExperienceTags = document.getElementById('filter-experience-tags');

// Home Lists
const opportunitiesList = document.getElementById('opportunities-list');
const opportunitiesCount = document.getElementById('opportunities-count');
const opportunitiesListTitle = document.getElementById('opportunities-list-title');
const bestMatchesList = document.getElementById('best-matches-list');

// Saved Jobs selectors
const savedJobsList = document.getElementById('saved-jobs-list');
const savedJobsCount = document.getElementById('saved-jobs-count');
const savedEmptyState = document.getElementById('saved-empty-state');
const savedExploreBtn = document.getElementById('saved-explore-btn');
const savedDeadlinesTracker = document.getElementById('saved-deadlines-tracker');

// Profile Page selectors
const profileAppliedCount = document.getElementById('profile-applied-count');
const profileSkillsTags = document.getElementById('profile-skills-tags');
const newSkillInput = document.getElementById('new-skill-input');
const skillsEditor = document.getElementById('skills-editor');
const skillsEditBtn = document.getElementById('skills-edit-btn');
const addSkillBtn = document.getElementById('add-skill-btn');
const resumeFileInput = document.getElementById('resume-file-input');
const resumeUploadLabel = document.getElementById('resume-upload-label');
const strengthValText = document.getElementById('strength-val');
const strengthTip = document.getElementById('strength-tip');
const strengthPanel = document.getElementById('strength-panel');
const progressRingBar = document.querySelector('.progress-ring-bar');
const profileApplicationsList = document.getElementById('profile-applications-list');
const appsViewAllBtn = document.getElementById('apps-view-all-btn');

// Details Panel selectors
const detailsBackBtn = document.getElementById('details-back-btn');
const detailsBookmarkBtn = document.getElementById('details-bookmark-btn');
const detailsApplyBtn = document.getElementById('details-apply-btn');
const detailsCategoryBadge = document.getElementById('details-category-badge');
const detailsLogo = document.getElementById('details-logo');
const detailsRole = document.getElementById('details-role');
const detailsCompany = document.getElementById('details-company');
const detailsSize = document.getElementById('details-size');
const detailsMatch = document.getElementById('details-match');
const detailsCompensation = document.getElementById('details-compensation');
const detailsLocation = document.getElementById('details-location');
const detailsDeadline = document.getElementById('details-deadline');
const detailsType = document.getElementById('details-type');
const detailsWorkStyle = document.getElementById('details-work-style');
const detailsDescription = document.getElementById('details-description');
const detailsRequirements = document.getElementById('details-requirements');
const detailsSkillsCloud = document.getElementById('details-skills-cloud');

// Details Tab selectors
const detailsPanelTabs = document.getElementById('details-panel-tabs');
const dtabAbout = document.getElementById('dtab-about');
const dtabRequirements = document.getElementById('dtab-requirements');
const dtabCompany = document.getElementById('dtab-company');
const dtabTips = document.getElementById('dtab-tips');

// Application Modal selectors
const applyModal = document.getElementById('apply-modal');
const applyModalTitle = document.getElementById('apply-modal-title');
const applyModalSubtitle = document.getElementById('apply-modal-subtitle');
const applyModalClose = document.getElementById('apply-modal-close');
const applyModalProgress = document.getElementById('apply-modal-progress');
const applyModalPrevBtn = document.getElementById('apply-modal-prev-btn');
const applyModalNextBtn = document.getElementById('apply-modal-next-btn');
const modalResumeBox = document.getElementById('modal-resume-box');
const modalResumeFileInput = document.getElementById('modal-resume-file-input');
const modalQuestionsContainer = document.getElementById('modal-questions-container');
const modalCoverLetterText = document.getElementById('modal-cover-letter-text');

// Kanban selectors
const countApplied = document.getElementById('count-applied');
const countInreview = document.getElementById('count-inreview');
const countInterview = document.getElementById('count-interview');
const countOffer = document.getElementById('count-offer');
const countRejected = document.getElementById('count-rejected');
const kanbanListApplied = document.getElementById('kanban-list-applied');
const kanbanListInreview = document.getElementById('kanban-list-inreview');
const kanbanListInterview = document.getElementById('kanban-list-interview');
const kanbanListOffer = document.getElementById('kanban-list-offer');
const kanbanListRejected = document.getElementById('kanban-list-rejected');
const kanbanTotalBadge = document.getElementById('kanban-total-badge');

// Explorer elements
const exploreDisciplineTabs = document.getElementById('explore-discipline-tabs');
const exploreRemotePill = document.getElementById('explore-remote-pill');
const exploreResultsCount = document.getElementById('explore-results-count');
const exploreJobsGrid = document.getElementById('explore-jobs-grid');
const trendingSearchesCloud = document.getElementById('trending-searches-cloud');
const locationsCloud = document.getElementById('locations-cloud');

// Notification Elements
const notificationBellBtn = document.getElementById('notification-bell-btn');
const notificationBadgeEl = document.getElementById('notification-badge-el');
const notificationDropdownMenu = document.getElementById('notification-dropdown-menu');
const notificationListItems = document.getElementById('notification-list-items');
const notificationClearAll = document.getElementById('notification-clear-all');

// Global Tracker State
let selectedJobId = null;
let appsLimitView = true;
let currentModalStep = 1;
let activeMessagingContact = "Stripe";

// --- 5. INITIALIZATION & AUTH CHECKS ---
function checkAuthAndInit() {
  const loginContainer = document.getElementById('login-container');
  const appLayout = document.querySelector('.app-layout');
  
  const storedUser = localStorage.getItem('hiredup_user');
  
  if (storedUser) {
    loginContainer.style.display = 'none';
    appLayout.style.display = 'grid';
    
    initProfileState();
    initTheme();
    updateDOMUserIdentity();
    renderAll();
    setupEventListeners();
    loadJobsFromBackend();
  } else {
    loginContainer.style.display = 'flex';
    appLayout.style.display = 'none';
    setupLoginListeners();
  }
}

function setupLoginListeners() {
  const loginForm = document.getElementById('login-form');
  const demoLoginBtn = document.getElementById('demo-login-btn');
  const toggleAuthModeBtn = document.getElementById('toggle-auth-mode-btn');
  const toggleAuthModeText = document.getElementById('toggle-auth-mode-text');
  const loginTitle = document.getElementById('login-title');
  const loginSubtitle = document.getElementById('login-subtitle');
  const nameInputGroup = document.getElementById('name-input-group');
  const passwordToggleBtn = document.getElementById('password-toggle-btn');
  const loginPassword = document.getElementById('login-password');
  const loginAlert = document.getElementById('login-alert');
  const otpInputGroup = document.getElementById('otp-input-group');
  const loginOtp = document.getElementById('login-otp');
  
  let isSignUp = false;

  const configureServerBtn = document.getElementById('configure-server-btn');
  if (configureServerBtn) {
    configureServerBtn.addEventListener('click', () => {
      const currentUrl = getApiBaseUrl();
      const updated = window.prompt('Enter Backend API URL (e.g. http://192.168.1.30:5000/api):', currentUrl);
      if (updated !== null) {
        const trimmed = updated.trim();
        if (trimmed) {
          localStorage.setItem('hiredup_api_url', trimmed);
        } else {
          localStorage.removeItem('hiredup_api_url');
        }
        if (loginAlert) {
          loginAlert.style.display = 'block';
          loginAlert.className = 'alert alert-info';
          loginAlert.querySelector('.alert-message').textContent = `Backend URL set to: ${getApiBaseUrl()}`;
        }
      }
    });
  }

  if (demoLoginBtn) {
    demoLoginBtn.addEventListener('click', async () => {
      try {
        const res = await fetchWithTimeout(`${getApiBaseUrl()}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'alex@hiredup.io', password: 'password' })
        }, 2000);
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.token) {
          localStorage.setItem('hiredup_token', data.token);
        }
      } catch (err) {
        console.warn("Demo offline login fallback:", err.message);
      }
      localStorage.setItem('hiredup_user', 'alex@hiredup.io');
      // If default user, reset cache back to defaults
      localStorage.removeItem('hiredup_user_profile_cache');
      window.location.reload();
    });
  }

  if (toggleAuthModeBtn) {
    toggleAuthModeBtn.addEventListener('click', () => {
      isSignUp = !isSignUp;
      
      if (otpInputGroup) {
        otpInputGroup.style.display = 'none';
        loginOtp.required = false;
        loginOtp.value = "";
      }
      document.getElementById('login-email').closest('.input-group').style.display = 'block';
      loginPassword.closest('.input-group').style.display = 'block';
      
      const rememberMeGroup = document.getElementById('remember-me-group');
      if (rememberMeGroup) rememberMeGroup.style.display = 'block';

      if (isSignUp) {
        loginTitle.textContent = "Create an account";
        loginSubtitle.textContent = "Sign up to start applying for roles";
        nameInputGroup.style.display = 'block';
        document.getElementById('login-name').required = true;
        document.getElementById('submit-auth-btn').textContent = "Sign Up";
        toggleAuthModeText.textContent = "Already have an account?";
        toggleAuthModeBtn.textContent = "Sign in";
      } else {
        loginTitle.textContent = "Welcome back";
        loginSubtitle.textContent = "Enter your credentials to access your dashboard";
        nameInputGroup.style.display = 'none';
        document.getElementById('login-name').required = false;
        document.getElementById('submit-auth-btn').textContent = "Sign In";
        toggleAuthModeText.textContent = "Don't have an account?";
        toggleAuthModeBtn.textContent = "Sign up";
      }
      if (loginAlert) loginAlert.style.display = 'none';
    });
  }

  if (passwordToggleBtn && loginPassword) {
    passwordToggleBtn.addEventListener('click', () => {
      const type = loginPassword.getAttribute('type') === 'password' ? 'text' : 'password';
      loginPassword.setAttribute('type', type);
    });
  }

  function showLoginError(msg) {
    if (!loginAlert) return;
    loginAlert.style.display = 'block';
    loginAlert.className = 'alert alert-error';
    loginAlert.querySelector('.alert-message').textContent = msg;
  }

  function showLoginInfo(msg) {
    if (!loginAlert) return;
    loginAlert.style.display = 'block';
    loginAlert.className = 'alert alert-info';
    loginAlert.querySelector('.alert-message').textContent = msg;
  }

  const forgotPasswordLink = document.getElementById('forgot-password-link');
  if (forgotPasswordLink) {
    forgotPasswordLink.addEventListener('click', (e) => {
      e.preventDefault();
      showLoginInfo("If you forgot your password, contact support or create a new account using Sign up.");
    });
  }

  function getLocalAccounts() {
    try {
      return JSON.parse(localStorage.getItem('hiredup_local_accounts') || '{}');
    } catch (e) {
      return {};
    }
  }

  async function hashPassword(secret) {
    if (window.crypto && window.crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(`hiredup_salt_v1:${secret}`);
      const digest = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 2166136261;
    for (let i = 0; i < secret.length; i++) {
      h ^= secret.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `fnv_${(h >>> 0).toString(16)}`;
  }

  function matchesLocalPassword(account, plainPassword, passwordHash) {
    if (!account) return false;
    if (account.passwordHash) return account.passwordHash === passwordHash;
    if (typeof account.password === 'string') return account.password === plainPassword;
    return false;
  }

  function finishUserSession(resolvedEmail, resolvedName, token = null) {
    const lowerEmail = resolvedEmail.trim().toLowerCase();
    if (token) {
      localStorage.setItem('hiredup_token', token);
    } else {
      localStorage.removeItem('hiredup_token');
    }
    localStorage.setItem('hiredup_user', lowerEmail);

    if (lowerEmail === 'alex@hiredup.io') {
      localStorage.removeItem('hiredup_user_profile_cache');
    } else {
      const savedProfileRaw = localStorage.getItem(`hiredup_profile_${lowerEmail}`);
      if (savedProfileRaw) {
        localStorage.setItem('hiredup_user_profile_cache', savedProfileRaw);
      } else {
        userProfile = JSON.parse(JSON.stringify(defaultUserProfile));
        userProfile.name = resolvedName || lowerEmail.split('@')[0];
        userProfile.email = lowerEmail;
        userProfile.applications = [];
        userProfile.appliedCount = 0;
        userProfile.offersCount = 0;
        userProfile.savedJobIds = [];
        userProfile.savedJobsNotes = {};
        userProfile.tickets = [];
        userProfile.notifications = [];
        userProfile.chats = {};
        saveUserProfileState();
      }
    }
    window.location.reload();
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = document.getElementById('submit-auth-btn');
      const email = document.getElementById('login-email').value.trim();
      const password = loginPassword.value;
      const name = isSignUp ? document.getElementById('login-name').value.trim() : "";
      const lowerEmail = email.toLowerCase();

      if (!email || !password || (isSignUp && !name)) {
        showLoginError("❌ Please fill in all fields.");
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lowerEmail)) {
        showLoginError("❌ Please enter a valid email address.");
        return;
      }

      if (isSignUp && password.length < 6) {
        showLoginError("❌ Password must be at least 6 characters long.");
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = isSignUp ? "Creating Account..." : "Signing In...";
      if (loginAlert) loginAlert.style.display = 'none';

      const passwordHash = await hashPassword(password);

      try {
        const endpoint = isSignUp ? '/auth/register' : '/auth/login';
        const payload = isSignUp ? { name, email: lowerEmail, password } : { email: lowerEmail, password };
        const res = await fetchWithTimeout(`${getApiBaseUrl()}${endpoint}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }, 25000);
        const data = await res.json().catch(() => ({}));

        if (res.ok && data.token) {
          const accounts = getLocalAccounts();
          accounts[lowerEmail] = {
            name: data.name || name || lowerEmail.split('@')[0],
            email: lowerEmail,
            passwordHash,
            createdOffline: false
          };
          localStorage.setItem('hiredup_local_accounts', JSON.stringify(accounts));
          finishUserSession(data.email || lowerEmail, data.name || name, data.token);
          return;
        }

        // If the backend responded and rejected login, check only if it's an offline-created account not yet on backend
        if (!isSignUp) {
          const accounts = getLocalAccounts();
          const existing = accounts[lowerEmail];
          if (existing && existing.createdOffline && matchesLocalPassword(existing, password, passwordHash)) {
            finishUserSession(lowerEmail, existing.name, null);
            return;
          }
        }

        showLoginError(`❌ ${data.error || "Incorrect email or password."}`);
      } catch (err) {
        // Offline / mobile-data fallback with STRICT password verification
        const accounts = getLocalAccounts();
        const existing = accounts[lowerEmail];

        if (isSignUp) {
          if (existing || lowerEmail === 'alex@hiredup.io') {
            showLoginError("❌ An account with this email already exists. Please Sign In.");
            return;
          }
          accounts[lowerEmail] = {
            name,
            email: lowerEmail,
            passwordHash,
            createdOffline: true
          };
          localStorage.setItem('hiredup_local_accounts', JSON.stringify(accounts));
          finishUserSession(lowerEmail, name, null);
          return;
        }

        // Strict Sign In check offline
        if (lowerEmail === 'alex@hiredup.io') {
          if (password !== 'password') {
            showLoginError("❌ Incorrect email or password.");
            return;
          }
          finishUserSession('alex@hiredup.io', 'Alex Kim', null);
          return;
        }

        if (!existing) {
          showLoginError('❌ Account not found. Please tap "Sign up" below to create an account first.');
          return;
        }

        if (!matchesLocalPassword(existing, password, passwordHash)) {
          showLoginError("❌ Incorrect password. Please try again.");
          return;
        }

        // Migrate legacy plaintext entry to hashed format cleanly
        if (existing.password && !existing.passwordHash) {
          delete existing.password;
          existing.passwordHash = passwordHash;
          localStorage.setItem('hiredup_local_accounts', JSON.stringify(accounts));
        }

        finishUserSession(lowerEmail, existing.name, null);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = isSignUp ? "Sign Up" : "Sign In";
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  fetch(`${getApiBaseUrl()}/health`).catch(() => {});
  checkAuthAndInit();
});

function updateDOMUserIdentity() {
  const name = userProfile.name || "Alex Kim";
  const initials = name.split(" ").map(w => w[0]).join("").slice(0,2).toUpperCase();

  // Sidebar profile
  const sidebarAvatar = document.querySelector('.sidebar-nav .footer-avatar');
  const sidebarName = document.querySelector('.sidebar-nav .user-fullname');
  const sidebarRole = document.querySelector('.sidebar-nav .user-role-title');
  if (sidebarAvatar) sidebarAvatar.textContent = initials;
  if (sidebarName) sidebarName.textContent = name;
  if (sidebarRole) sidebarRole.textContent = "CS & Design Student";

  // Dashboard Greeting title
  const greetingTitle = document.querySelector('.greeting-title');
  if (greetingTitle) greetingTitle.textContent = `Good morning, ${name} 👋`;

  // Profile page
  const profileAvatar = document.querySelector('#page-profile .profile-avatar');
  const profileName = document.querySelector('#page-profile .profile-info h2');
  if (profileAvatar) profileAvatar.textContent = initials;
  if (profileName) profileName.textContent = name;

  // Mobile topbar avatar initials
  const mobileTopbarInitials = document.getElementById('mobile-topbar-initials');
  if (mobileTopbarInitials) mobileTopbarInitials.textContent = initials;
}

// Switch tabs routing logic
function switchTab(tabId) {
  navTabs.forEach(tab => {
    if (tab.dataset.tab === tabId) {
      tab.classList.add('active');
    } else {
      tab.classList.remove('active');
    }
  });

  let matchedBottomTab = false;
  mobileNavBtns.forEach(btn => {
    if (btn.dataset.tab === tabId) {
      btn.classList.add('active');
      matchedBottomTab = true;
    } else {
      btn.classList.remove('active');
    }
  });
  if (mobileMoreBtn) {
    mobileMoreBtn.classList.toggle('active', !matchedBottomTab);
  }
  mobileSheetItems.forEach(item => {
    item.classList.toggle('active', item.dataset.tab === tabId);
  });
  if (mobileMoreBackdrop) {
    mobileMoreBackdrop.classList.remove('open');
  }
  if (sidebarNavEl) {
    sidebarNavEl.classList.remove('mobile-open');
  }
  if (mobileSidebarBackdrop) {
    mobileSidebarBackdrop.classList.remove('open');
  }

  Object.keys(pages).forEach(key => {
    if (key === tabId) {
      pages[key].classList.add('active');
    } else if (key !== 'details') {
      pages[key].classList.remove('active');
    }
  });

  // Re-renders
  if (tabId === 'home') renderDashboardLists();
  else if (tabId === 'explore') renderExplorePage();
  else if (tabId === 'saved') renderSavedJobs();
  else if (tabId === 'companies') renderCompaniesDirectory();
  else if (tabId === 'prep') renderInterviewPrep();
  else if (tabId === 'messaging') renderMessagingSystem();
  else if (tabId === 'analytics') renderAnalyticsPage();
  else if (tabId === 'profile') renderProfile();
  
  // Close details overlay if open when switching tabs
  if (pages.details.classList.contains('open')) {
    pages.details.classList.remove('open');
  }
}

// --- 6. RENDER COMPONENTS ---

function renderAll() {
  renderNotifications();
  renderDashboardLists();
  renderExplorePage();
  renderSavedJobs();
  renderCompaniesDirectory();
  renderProfile();
  renderInterviewPrep();
  renderMessagingSystem();
  renderAnalyticsPage();
  renderNegotiationCalculator();
  renderSupportDesk();
}

// --- RECOMMENDATIONS ENGINE MATCH SCORING ---
function calculateDynamicMatchScore(job) {
  // Score based on skills matched
  let matchingSkills = 0;
  job.skills.forEach(skill => {
    if (userProfile.skills.includes(skill)) {
      matchingSkills++;
    }
  });
  
  const skillRatio = job.skills.length > 0 ? (matchingSkills / job.skills.length) : 0;
  let score = 60 + Math.round(skillRatio * 30); // scale between 60% and 90%
  
  // Extra points for GPA alignment
  if (userProfile.gpa >= 3.7) score += 5;
  else if (userProfile.gpa >= 3.5) score += 3;
  
  // Bonus for education keyword matching
  if (job.about.toLowerCase().includes("university") || job.requirements.some(r => r.toLowerCase().includes("bachelor"))) {
    score += 5;
  }
  
  // Cap at 99%
  return Math.min(score, 99);
}

// Render Dashboard (Home)
function renderDashboardLists() {
  // Update recommendations score on jobs
  jobOpportunities.forEach(job => {
    job.matchScore = calculateDynamicMatchScore(job);
  });

  let filtered = jobOpportunities.filter(job => {
    if (filters.searchQuery) {
      const q = filters.searchQuery.toLowerCase();
      const matchText = (job.company + " " + job.role + " " + job.category).toLowerCase();
      if (!matchText.includes(q)) return false;
    }
    if (filters.dashboardCategory !== "All" && job.category !== filters.dashboardCategory) return false;
    if (filters.dashboardType !== "All" && job.type !== filters.dashboardType) return false;
    if (filters.dashboardLevel !== "All" && job.level !== filters.dashboardLevel) return false;
    return true;
  });

  if (filters.searchQuery) {
    opportunitiesListTitle.textContent = `Results for '${filters.searchQuery}'`;
  } else {
    opportunitiesListTitle.textContent = "All Opportunities";
  }
  opportunitiesCount.textContent = `${filtered.length} job${filtered.length === 1 ? '' : 's'}`;

  // Render list
  if (filtered.length === 0) {
    opportunitiesList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🔍</div>
        <h3>No opportunities found</h3>
        <p>Try clearing your search query or modifying filters.</p>
      </div>
    `;
  } else {
    opportunitiesList.innerHTML = filtered.map(job => {
      const isSaved = userProfile.savedJobIds.includes(job.id);
      return `
        <div class="job-row" data-job-id="${job.id}">
          <div class="row-logo-container" data-job-id="${job.id}">
            <div class="company-logo ${job.logoClass}">${job.logoLetter}</div>
          </div>
          <div class="job-row-details" data-job-id="${job.id}">
            <div class="row-top">
              <h3 class="row-role-title">${job.role}</h3>
              <span class="row-match-pill">${job.matchScore}% Match</span>
            </div>
            <div class="row-meta-line">
              <span class="row-company-name">${job.company}</span>
              <span class="dot-separator">&bull;</span>
              <span class="row-location">${job.location}</span>
              <span class="dot-separator">&bull;</span>
              <span class="row-posted-ago">${job.posted}</span>
            </div>
            <div class="row-bottom">
              <span class="row-compensation">${job.compensation}</span>
              <span class="row-deadline-pill">Deadline ${formatDeadline(job.deadline)}</span>
            </div>
          </div>
          <div class="row-actions">
            <button class="bookmark-toggle-btn ${isSaved ? 'bookmarked' : ''}" data-action-id="${job.id}" aria-label="Bookmark">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="${isSaved ? 'currentColor' : 'none'}"><path stroke="currentColor" stroke-width="2.5" d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/></svg>
            </button>
          </div>
        </div>
      `;
    }).join("");
  }

  // Best Matches Recommendations
  let bestMatches = [...jobOpportunities]
    .sort((a,b) => b.matchScore - a.matchScore)
    .slice(0, 3);

  bestMatchesList.innerHTML = bestMatches.map(job => {
    return `
      <div class="match-card" data-job-id="${job.id}">
        <div class="match-card-top" data-job-id="${job.id}">
          <div class="company-logo ${job.logoClass}">${job.logoLetter}</div>
          <span class="match-score-badge">
            ⚡ ${job.matchScore}% Match
          </span>
        </div>
        <div class="match-card-body" data-job-id="${job.id}">
          <h3 class="match-role">${job.role}</h3>
          <span class="match-company">${job.company} &bull; ${job.location}</span>
        </div>
        <div class="match-card-footer" data-job-id="${job.id}">
          <span class="match-compensation">${job.compensation}</span>
          <span class="match-type-pill">${job.type}</span>
        </div>
      </div>
    `;
  }).join("");

  renderKanban();
}

// Render Application Pipeline Kanban Tracker
function renderKanban() {
  const columns = {
    "Applied": [],
    "In Review": [],
    "Interview": [],
    "Offer": [],
    "Rejected": []
  };

  userProfile.applications.forEach(app => {
    if (columns[app.status] !== undefined) {
      columns[app.status].push(app);
    } else {
      columns["Applied"].push(app);
    }
  });

  // Render Kanban cards
  Object.keys(columns).forEach(status => {
    const listContainer = document.getElementById(`kanban-list-${status.replace(/\s+/g, '').toLowerCase()}`);
    const countBadge = document.getElementById(`count-${status.replace(/\s+/g, '').toLowerCase()}`);
    
    if (countBadge) countBadge.textContent = columns[status].length;
    
    if (columns[status].length === 0) {
      listContainer.innerHTML = `<div class="kanban-empty-hint">Empty stage</div>`;
    } else {
      listContainer.innerHTML = columns[status].map(app => {
        return `
          <div class="kanban-card" draggable="true" data-app-id="${app.id}">
            <h5 class="kanban-card-title">${app.role}</h5>
            <span class="kanban-card-company">${app.company}</span>
            <div class="kanban-card-footer">
              <span class="k-match">${app.matchScore || 85}% Match</span>
              <span class="k-type">${app.dateApplied || 'Today'}</span>
            </div>
          </div>
        `;
      }).join("");
    }
  });

  kanbanTotalBadge.textContent = `${userProfile.applications.length} application${userProfile.applications.length === 1 ? '' : 's'}`;
  
  // Attach Native HTML5 Drag and Drop events
  setupDragAndDrop();
}

function setupDragAndDrop() {
  const cards = document.querySelectorAll('.kanban-card');
  const cols = document.querySelectorAll('.kanban-cards-list');

  cards.forEach(card => {
    card.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', card.dataset.appId);
      card.style.opacity = '0.5';
    });

    card.addEventListener('dragend', () => {
      card.style.opacity = '1';
      cols.forEach(c => c.classList.remove('drag-over'));
    });
  });

  cols.forEach(col => {
    col.addEventListener('dragover', (e) => {
      e.preventDefault();
      col.classList.add('drag-over');
    });

    col.addEventListener('dragleave', () => {
      col.classList.remove('drag-over');
    });

    col.addEventListener('drop', (e) => {
      e.preventDefault();
      col.classList.remove('drag-over');
      const appId = parseInt(e.dataTransfer.getData('text/plain'));
      const newStatus = col.dataset.status;
      
      const app = userProfile.applications.find(a => a.id === appId);
      if (app && app.status !== newStatus) {
        const oldStatus = app.status;
        app.status = newStatus;
        app.statusClass = `badge-${newStatus.toLowerCase().replace(/\s+/g, '')}`;
        
        logActivity(`Moved ${app.company} (${app.role}) from '${oldStatus}' to '${newStatus}'`);
        saveUserProfileState();
        renderKanban();
        renderProfile();
        renderAnalyticsPage();
        
        // Trigger alert of progress
        if (newStatus === "Interview") {
          addNotification(`Scheduled interview phase for ${app.role} at ${app.company}. Good luck!`);
          showToast(`Preparation guide unlocked in Interview Prep for ${app.company}!`);
        } else if (newStatus === "Offer") {
          addNotification(`🎉 Congratulations! You received an offer from ${app.company}!`);
          showToast(`Salary benchmarking loaded for your ${app.company} offer!`);
        }
      }
    });
  });
}

function logActivity(text) {
  const logContainer = document.getElementById('dashboard-activity-log');
  if (!logContainer) return;
  
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const row = document.createElement('div');
  row.className = 'activity-row';
  row.innerHTML = `<span class="activity-time">${time}</span><span class="activity-text">${text}</span>`;
  logContainer.prepend(row);
}

// Render Explore Page
function renderExplorePage() {
  let filtered = jobOpportunities.filter(job => {
    if (filters.exploreCategory !== "All" && job.category !== filters.exploreCategory) return false;
    if (filters.exploreRemoteOnly && !job.isRemote) return false;
    return true;
  });

  exploreResultsCount.textContent = `${filtered.length} result${filtered.length === 1 ? '' : 's'} found`;

  if (filtered.length === 0) {
    exploreJobsGrid.innerHTML = `
      <div class="empty-state" style="grid-column: 1/-1;">
        <div class="empty-icon">🔍</div>
        <h3>No jobs matched criteria</h3>
        <p>Modify category tabs or toggle remote options.</p>
      </div>
    `;
  } else {
    exploreJobsGrid.innerHTML = filtered.map(job => {
      const isSaved = userProfile.savedJobIds.includes(job.id);
      return `
        <div class="job-row" data-job-id="${job.id}">
          <div class="row-logo-container" data-job-id="${job.id}">
            <div class="company-logo ${job.logoClass}">${job.logoLetter}</div>
          </div>
          <div class="job-row-details" data-job-id="${job.id}">
            <div class="row-top">
              <h3 class="row-role-title">${job.role}</h3>
              <span class="row-match-pill">${job.matchScore}% Match</span>
            </div>
            <div class="row-meta-line">
              <span class="row-company-name">${job.company}</span>
              <span class="dot-separator">&bull;</span>
              <span class="row-location">${job.isRemote ? "Remote" : job.location}</span>
            </div>
            <div class="row-bottom">
              <span class="row-compensation">${job.compensation}</span>
              <span class="row-deadline-pill">${job.type}</span>
            </div>
          </div>
          <div class="row-actions">
            <button class="bookmark-toggle-btn ${isSaved ? 'bookmarked' : ''}" data-action-id="${job.id}" aria-label="Bookmark">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="${isSaved ? 'currentColor' : 'none'}"><path stroke="currentColor" stroke-width="2.5" d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/></svg>
            </button>
          </div>
        </div>
      `;
    }).join("");
  }
}

// Render Saved Jobs & Wishlist with editable notes
function renderSavedJobs() {
  const savedList = jobOpportunities.filter(job => userProfile.savedJobIds.includes(job.id));
  savedJobsCount.textContent = `${savedList.length} saved opportunit${savedList.length === 1 ? 'y' : 'ies'}`;

  if (savedList.length === 0) {
    savedJobsList.innerHTML = "";
    savedEmptyState.style.display = "flex";
  } else {
    savedEmptyState.style.display = "none";
    savedJobsList.innerHTML = savedList.map(job => {
      const notes = userProfile.savedJobsNotes[job.id] || "";
      return `
        <div class="job-row" data-job-id="${job.id}">
          <div class="row-logo-container" data-job-id="${job.id}">
            <div class="company-logo ${job.logoClass}">${job.logoLetter}</div>
          </div>
          <div class="job-row-details" data-job-id="${job.id}">
            <div class="row-top">
              <h3 class="row-role-title">${job.role}</h3>
              <span class="row-match-pill">${job.matchScore}% Match</span>
            </div>
            <div class="row-meta-line">
              <span class="row-company-name">${job.company}</span>
              <span class="dot-separator">&bull;</span>
              <span class="row-location">${job.location}</span>
            </div>
            <!-- Wishlist prep notes editable element -->
            <div class="saved-job-note-area" onclick="event.stopPropagation()">
              <textarea placeholder="Write interview prep tasks or application checklist notes here..." data-job-id="${job.id}">${notes}</textarea>
            </div>
          </div>
          <div class="row-actions">
            <button class="bookmark-toggle-btn bookmarked" data-action-id="${job.id}" aria-label="Unbookmark">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path stroke="currentColor" stroke-width="2.5" d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/></svg>
            </button>
          </div>
        </div>
      `;
    }).join("");

    // Hook notes textareas to auto save profile state
    document.querySelectorAll('.saved-job-note-area textarea').forEach(textarea => {
      textarea.addEventListener('input', (e) => {
        const jobId = parseInt(e.target.dataset.jobId);
        userProfile.savedJobsNotes[jobId] = e.target.value;
        saveUserProfileState();
      });
    });
  }

  // Deadlines calendar widget rendering
  if (savedList.length === 0) {
    savedDeadlinesTracker.innerHTML = `<div class="label-muted" style="font-size: 11px;">No deadlines saved.</div>`;
  } else {
    savedDeadlinesTracker.innerHTML = savedList.map(job => {
      const isUrgent = job.deadline.toLowerCase().includes("jun");
      return `
        <div class="deadline-item">
          <div class="deadline-item-left">
            <span class="deadline-role">${job.role}</span>
            <span class="deadline-company">${job.company}</span>
          </div>
          <span class="deadline-date-badge ${isUrgent ? 'urgent' : ''}">${formatDeadline(job.deadline)}</span>
        </div>
      `;
    }).join("");
  }
}

// Render Company Profiles directory
function renderCompaniesDirectory() {
  const grid = document.getElementById('companies-grid-container');
  if (!grid) return;

  const filtered = companiesProfiles.filter(company => {
    if (filters.companyQuery) {
      const q = filters.companyQuery.toLowerCase();
      return company.name.toLowerCase().includes(q) || company.industry.toLowerCase().includes(q);
    }
    return true;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;">No companies found matching criteria.</div>`;
  } else {
    grid.innerHTML = filtered.map(c => {
      const companyJobsCount = jobOpportunities.filter(j => j.company.toLowerCase() === c.name.toLowerCase()).length;
      const matchingJob = jobOpportunities.find(j => j.company.toLowerCase() === c.name.toLowerCase());
      const logoLetter = matchingJob ? matchingJob.logoLetter : c.name[0];
      const logoClass = matchingJob ? matchingJob.logoClass : 'logo-stripe';
      return `
        <div class="company-card">
          <div class="company-card-top">
            <div class="company-logo ${logoClass}">${logoLetter}</div>
            <span class="company-card-size">${c.size}</span>
          </div>
          <h3>${c.name}</h3>
          <span class="company-card-hq">📍 ${c.hq.split(',')[0]}</span>
          <p class="company-card-desc">${c.description.substring(0, 100)}...</p>
          <div class="company-card-footer">
            <span class="label-muted" style="font-size: 11px;">${companyJobsCount} roles open</span>
            <button class="company-open-jobs-btn" data-company-name="${c.name}">Open Roles &rarr;</button>
          </div>
        </div>
      `;
    }).join("");

    // Bind open roles redirection
    document.querySelectorAll('.company-open-jobs-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const comp = btn.dataset.companyName;
        filters.searchQuery = comp;
        searchInput.value = comp;
        searchClearBtn.style.display = "block";
        switchTab('home');
      });
    });
  }
}

// Render Interview Prep sandbox & coach
const problemsBoilerplates = {
  twosum: {
    title: "1. Two Sum",
    desc: "Given an array of integers <code>nums</code> and an integer <code>target</code>, return indices of the two numbers such that they add up to <code>target</code>. You may assume that each input would have exactly one solution.",
    python: "def twoSum(nums, target):\n    # Write Python 3 solution here\n    # Example: return [0, 1]\n    seen = {}\n    for i, num in enumerate(nums):\n        diff = target - num\n        if diff in seen:\n            return [seen[diff], i]\n        seen[num] = i\n    return []",
    javascript: "function twoSum(nums, target) {\n    // Write JavaScript solution here\n    const seen = new Map();\n    for (let i = 0; i < nums.length; i++) {\n        const diff = target - nums[i];\n        if (seen.has(diff)) {\n            return [seen.get(diff), i];\n        }\n        seen.set(nums[i], i);\n    }\n    return [];\n}"
  },
  revstr: {
    title: "344. Reverse String",
    desc: "Write a function that reverses a string. The input string is given as an array of characters <code>s</code>. You must modify the input array in-place with O(1) extra memory.",
    python: "def reverseString(s):\n    # Reverse array in-place\n    left, right = 0, len(s) - 1\n    while left < right:\n        s[left], s[right] = s[right], s[left]\n        left += 1\n        right -= 1",
    javascript: "function reverseString(s) {\n    // Reverse array in place\n    let left = 0, right = s.length - 1;\n    while (left < right) {\n        let temp = s[left];\n        s[left] = s[right];\n        s[right] = temp;\n        left++;\n        right--;\n    }\n}"
  },
  parentheses: {
    title: "20. Valid Parentheses",
    desc: "Given a string <code>s</code> containing just the characters <code>'(', ')', '{', '}', '[' and ']'</code>, determine if the input string is valid. Brackets must close in the correct order.",
    python: "def isValid(s):\n    stack = []\n    mapping = {\")\": \"(\", \"}\": \"{\", \"]\": \"[\"}\n    for char in s:\n        if char in mapping:\n            top = stack.pop() if stack else '#'\n            if mapping[char] != top:\n                return False\n        else:\n            stack.append(char)\n    return not stack",
    javascript: "function isValid(s) {\n    const stack = [];\n    const map = { ')': '(', '}': '{', ']': '[' };\n    for (let char of s) {\n        if (map[char]) {\n            const top = stack.pop() || '#';\n            if (map[char] !== top) return false;\n        } else {\n            stack.push(char);\n        }\n    }\n    return stack.length === 0;\n}"
  }
};

function renderInterviewPrep() {
  const probSelect = document.getElementById('sandbox-problem-select');
  const langSelect = document.getElementById('sandbox-lang-select');
  const problemTitle = document.getElementById('sandbox-problem-statement');
  const editor = document.getElementById('sandbox-code-editor');
  
  if (!probSelect || !langSelect || !problemTitle || !editor) return;

  const selectedProb = probSelect.value;
  const selectedLang = langSelect.value;

  const data = problemsBoilerplates[selectedProb];
  problemTitle.innerHTML = `<h4>${data.title}</h4><p>${data.desc}</p>`;
  
  // Set code template
  editor.value = data[selectedLang];
}

// Run technical code simulation
function runCodingSandboxSimulation() {
  const consoleLog = document.getElementById('sandbox-console-log');
  const code = document.getElementById('sandbox-code-editor').value;
  const prob = document.getElementById('sandbox-problem-select').value;
  
  consoleLog.className = "console-output";
  consoleLog.textContent = "Compiling solution on secure cloud sandbox...";

  setTimeout(() => {
    if (!code.trim() || code.includes("Write Python") || code.includes("Write JavaScript")) {
      consoleLog.className = "console-output error";
      consoleLog.textContent = "Error: Solution boilerplate unmodified. Please write algorithm code.";
      return;
    }
    
    // Check key DSA keywords
    let passed = false;
    if (prob === "twosum" && (code.includes("seen") || code.includes("Map") || code.includes("enumerate"))) passed = true;
    if (prob === "revstr" && (code.includes("left") || code.includes("right") || code.includes("temp"))) passed = true;
    if (prob === "parentheses" && (code.includes("stack") || code.includes("pop") || code.includes("push") || code.includes("append"))) passed = true;

    if (passed) {
      consoleLog.className = "console-output success";
      consoleLog.textContent = `✔ Test Case 1 Passed: Optimal runtime O(N)\n✔ Test Case 2 Passed: Space complexity constraint satisfied\nResult: 100% tests successful.`;
      logActivity(`Code Sandbox: Completed challenge '${problemsBoilerplates[prob].title}' successfully.`);
    } else {
      consoleLog.className = "console-output error";
      consoleLog.textContent = `✖ Test Case 1 Failed: Expected output mismatch or slow execution time.\nResult: 0% tests passed. Traceback: Incorrect Indices output.`;
    }
  }, 1000);
}

// Behavioral Coach response analysis
const behavioralCoachMockAnswers = {
  conflict: "Situation: During our React dashboard class project, two developers disagreed on using Redux vs Context. Task: We had a tight 1-week deadline and integration was halted. Action: I scheduled a 30-min comparative benchmarking session, evaluating code complexity and render speeds. We chose Context for simplicity. Result: We deployed 2 days early and received an A grade.",
  failure: "Situation: At StartupXYZ, I pushed a database script that lacked indexing, slowing APIs down by 400ms. Task: Restore high transaction speeds under heavy client traffic. Action: I rolled back immediately, benchmarked slow queries in SQL EXPLAIN, and built a compound index. Result: API latency dropped below 50ms, improving conversion by 15%.",
  whyus: "Situation: I have worked on web applications and frontend designs. Task: Apply my React and layouts mastery to Stripe's developer platforms. Action: I analyzed Stripe's API developer aesthetics, noting design system consistencies. Result: I can ship pixel-perfect features, increasing conversion rates for global clients."
};

function analyzeBehavioralResponse() {
  const txt = document.getElementById('behavioral-response-text').value.trim();
  const reportBox = document.getElementById('behavioral-report-box');
  const prompt = document.getElementById('behavioral-prompt-select').value;
  
  if (!txt) {
    showToast("Please write or load a response to analyze.");
    return;
  }

  reportBox.style.display = "block";
  const starScore = document.getElementById('bmetric-star');
  const clarity = document.getElementById('bmetric-clarity');
  const keywords = document.getElementById('bmetric-keywords');
  const suggsList = document.getElementById('behavioral-suggestions-list');

  // Basic NLP rules
  const wordCount = txt.split(/\s+/).length;
  const hasSituation = txt.toLowerCase().includes("situation") || txt.toLowerCase().includes("s:");
  const hasAction = txt.toLowerCase().includes("action") || txt.toLowerCase().includes("a:");
  const hasResult = txt.toLowerCase().includes("result") || txt.toLowerCase().includes("r:");

  let score = 30;
  let matches = [];
  
  if (wordCount > 60) score += 20;
  if (hasSituation) { score += 15; matches.push("Situation"); }
  if (hasAction) { score += 15; matches.push("Action"); }
  if (hasResult) { score += 20; matches.push("Result"); }

  starScore.textContent = `${score}%`;
  clarity.textContent = wordCount > 100 ? "Excellent" : "Moderate";
  keywords.textContent = `${matches.length} STAR Indicators`;

  let bullets = [];
  if (score < 60) {
    bullets.push("Structure your response using explicit labels: 'Situation:', 'Task:', 'Action:', 'Result:'.");
    bullets.push("Increase your answer length. Target 120-150 words to provide thorough contextual details.");
  } else {
    bullets.push("✔ Perfect STAR formatting structure.");
    bullets.push("Tip: Add quantitative metrics to the 'Result' (e.g. 'reduced latency by 25%' rather than just 'faster').");
  }
  
  suggsList.innerHTML = bullets.map(b => `<li>${b}</li>`).join("");
  logActivity(`Interview prep: Evaluated mock behavioral response for prompt '${prompt}'`);
}

// Render Messaging Chat panel
function renderMessagingSystem() {
  const contactList = document.getElementById('chat-channels-list');
  const msgHistory = document.getElementById('chat-messages-box');
  const chatHeaderName = document.getElementById('chat-header-name');
  const chatHeaderRole = document.getElementById('chat-header-role');
  const chatHeaderAvatar = document.getElementById('chat-header-avatar');

  if (!contactList || !msgHistory) return;

  const contactsData = {
    Stripe: { name: "Sarah Chen", role: "Lead Tech Recruiter at Stripe", initials: "SC" },
    Figma: { name: "Daniel Ko", role: "Design Lead at Figma", initials: "DK" },
    Notion: { name: "Elena Rostova", role: "Technical Recruiter at Notion", initials: "ER" },
    Swiggy: { name: "Rohan Mehta", role: "PM Lead at Swiggy", initials: "RM" }
  };

  // Render contacts list sidebar
  contactList.innerHTML = Object.keys(contactsData).map(key => {
    const chatArr = userProfile.chats[key] || [];
    const lastMsg = chatArr.length > 0 ? chatArr[chatArr.length - 1].text : "No messages yet";
    const isActive = activeMessagingContact === key;
    return `
      <div class="chat-contact-row ${isActive ? 'active' : ''}" data-contact="${key}">
        <div class="contact-avatar">${contactsData[key].initials}</div>
        <div class="contact-meta">
          <span class="contact-name">${contactsData[key].name} (${key})</span>
          <span class="contact-last-msg">${lastMsg}</span>
        </div>
      </div>
    `;
  }).join("");

  // Update Header details
  const activeDetails = contactsData[activeMessagingContact];
  chatHeaderName.textContent = activeDetails.name;
  chatHeaderRole.textContent = activeDetails.role;
  chatHeaderAvatar.textContent = activeDetails.initials;

  // Render messaging bubbles
  const messages = userProfile.chats[activeMessagingContact] || [];
  if (messages.length === 0) {
    msgHistory.innerHTML = `<div class="label-muted" style="text-align: center; margin-top: 50px; font-size: 12px;">No messages. Send a message to start conversing!</div>`;
  } else {
    msgHistory.innerHTML = messages.map(m => {
      const isUser = m.sender === "user";
      return `<div class="chat-bubble ${isUser ? 'user' : 'recruiter'}">${m.text}</div>`;
    }).join("");
  }

  // Scroll to bottom
  msgHistory.scrollTop = msgHistory.scrollHeight;
}

// Recruiter Bot typing reply simulator
function sendChatMessage() {
  const msgInput = document.getElementById('chat-msg-input');
  const msgText = msgInput.value.trim();
  if (!msgText) return;

  // Initialize array if empty
  if (!userProfile.chats[activeMessagingContact]) {
    userProfile.chats[activeMessagingContact] = [];
  }

  // Add user message bubble
  userProfile.chats[activeMessagingContact].push({ sender: "user", text: msgText });
  msgInput.value = "";
  
  renderMessagingSystem();
  saveUserProfileState();

  // Recruiters automated context replies
  const automatedReplies = {
    Stripe: [
      "Thanks for sending this over, Alex. I checked your React skills. Let's block 30 minutes on Thursday at 3 PM for the coding screen. Do you need any DSA preparation tips?",
      "That works for me. I've sent a calendar invite. Looking forward to our chat!"
    ],
    Figma: [
      "Interesting perspective! I am discussing your UX prototypes with the team. I'll get back to you with structured slot proposals by Friday."
    ],
    Notion: [
      "Thanks for the details! We are screening backend candidates on database modeling. Can you discuss index optimization approaches in Postgres?"
    ],
    Swiggy: [
      "Got it. Our product round will evaluate metric estimations and wireframing clarity. Prepare to discuss a case study around food delivery drop-offs."
    ]
  };

  // Trigger Typing Indicator
  const msgHistory = document.getElementById('chat-messages-box');
  const typingBubble = document.createElement('div');
  typingBubble.className = 'typing-bubble';
  typingBubble.innerHTML = `<span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>`;
  msgHistory.appendChild(typingBubble);
  msgHistory.scrollTop = msgHistory.scrollHeight;

  setTimeout(() => {
    typingBubble.remove();
    
    // Pick response
    const pool = automatedReplies[activeMessagingContact] || ["Thank you. I have logged this update in our recruitment database."];
    const reply = pool[Math.floor(Math.random() * pool.length)];

    userProfile.chats[activeMessagingContact].push({ sender: "recruiter", text: reply });
    
    // Add Alert notification
    addNotification(`New chat reply from ${activeMessagingContact} recruiter.`);
    renderMessagingSystem();
    saveUserProfileState();
  }, 2000);
}

// Render Analytics funnel & charts
function renderAnalyticsPage() {
  const totalApps = document.getElementById('stats-total-apps');
  const convRate = document.getElementById('stats-conv-rate');
  const avgMatch = document.getElementById('stats-avg-match');
  const appearancesList = document.getElementById('analytics-appearances-list');

  if (!totalApps || !convRate) return;

  const applications = userProfile.applications || [];
  totalApps.textContent = applications.length;

  const interviewCount = applications.filter(a => a.status === "Interview" || a.status === "Offer").length;
  const rate = applications.length > 0 ? Math.round((interviewCount / applications.length) * 100) : 0;
  convRate.textContent = `${rate}%`;

  let totalMatch = 0;
  applications.forEach(a => totalMatch += (a.matchScore || 85));
  const avg = applications.length > 0 ? Math.round(totalMatch / applications.length) : 85;
  avgMatch.textContent = `${avg}%`;

  // Draw Pipeline Stage Horizontal Funnel
  const funnelGraph = document.getElementById('analytics-funnel-graph');
  const stages = ["Applied", "In Review", "Interview", "Offer", "Rejected"];
  
  let maxCount = 0;
  const counts = stages.map(s => {
    const count = applications.filter(a => a.status === s).length;
    if (count > maxCount) maxCount = count;
    return { stage: s, count: count };
  });

  funnelGraph.innerHTML = counts.map(item => {
    const widthPercentage = maxCount > 0 ? (item.count / maxCount) * 80 + 20 : 20; // scale between 20% and 100%
    return `
      <div class="funnel-row">
        <span class="funnel-label">${item.stage}</span>
        <div class="funnel-bar-wrapper">
          <div class="funnel-bar-fill" style="width: ${item.count > 0 ? widthPercentage : 0}%;"></div>
        </div>
        <span class="funnel-val">${item.count}</span>
      </div>
    `;
  }).join("");

  // Recruiter profile views
  const appearances = [
    { text: "Google Recruiter searched for 'React TypeScript'", time: "30 minutes ago" },
    { text: "Figma recruiter viewed your 'Figma Prototyping' skill credentials", time: "2 hours ago" },
    { text: "Netflix Technical Manager viewed your bio description", time: "1 day ago" },
    { text: "Spotify recruiter searched for 'Python SQL'", time: "2 days ago" }
  ];

  appearancesList.innerHTML = appearances.map(a => {
    return `
      <div class="activity-row">
        <span class="activity-time">${a.time}</span>
        <span class="activity-text">${a.text}</span>
      </div>
    `;
  }).join("");
}

// Render Salary Negotiation Calculator Counter scripts
const counterOfferScripts = {
  polite: "Subject: Offer Valuation Proposal - [Company] - [Role]\n\nDear Hiring Team,\n\nThank you very much for offering me the [Role] opportunity at [Company]. I am incredibly excited about the prospect of joining the team and contributing to your development pipeline.\n\nBefore signing, I wanted to discuss the compensation package. Given my background in React and Python, alongside standard market benchmarks for [Role] internships in [Location] (which average ₹[Benchmark]/month), I was hoping we could align the base compensation closer to ₹[CounterOffer]/month.\n\nI am confident I will deliver high value quickly and appreciate your consideration of this proposal.\n\nBest regards,\n[Name]",
  competing: "Subject: Compensation Review Discussion - [Company]\n\nDear HR Partner,\n\nThank you for extending this offer. I have enjoyed discussing the team's roadmap and core API development objectives.\n\nI currently have a competing offer for a similar role that benchmarks at ₹[CounterOffer]/month. However, because [Company]'s technical stack and product culture align much closer to my skills, I would prefer to sign with you.\n\nIf we could match the compensation at ₹[CounterOffer]/month, I would be happy to conclude discussions and sign the offer letter today.\n\nBest regards,\n[Name]",
  skills: "Subject: Offer Discussion & Value Alignment - [Company]\n\nDear [Manager],\n\nThank you for offering me the [Role] position at [Company].\n\nGiven the requirements around API development and frontend performance tuning, my core skills in React/Node and proven experience optimizing latency by 15% during my prior internship align perfectly with your roadmap.\n\nTo reflect this value and align closer to regional tech benchmarks (which stand at ₹[Benchmark]/month), I would like to propose a base salary of ₹[CounterOffer]/month.\n\nLooking forward to aligning on these figures!\n\nBest regards,\n[Name]"
};

function renderNegotiationCalculator() {
  const company = document.getElementById('neg-company').value.trim() || "Stripe";
  const salary = parseFloat(document.getElementById('neg-salary').value) || 75000;
  const level = document.getElementById('neg-level').value;
  const loc = document.getElementById('neg-location').value;
  const assessmentBox = document.getElementById('neg-assessment-box');
  const activeTab = document.querySelector('#neg-script-tabs .active')?.dataset.style || "polite";
  const scriptTextarea = document.getElementById('neg-script-textarea');

  if (!assessmentBox || !scriptTextarea) return;

  // Calculate benchmarks average
  let benchmark = 80000;
  if (level === "entry") benchmark = 120000;
  else if (level === "mid") benchmark = 220000;

  if (loc === "remote") benchmark *= 1.10;
  else if (loc === "other") benchmark *= 0.80;

  benchmark = Math.round(benchmark);

  // Position range indicators
  assessmentBox.style.display = "block";
  const percentDiff = Math.round(((salary - benchmark) / benchmark) * 100);
  const verdict = document.getElementById('neg-rating-verdict');
  
  // Marker slide styling
  const markerAverage = document.getElementById('marker-average');
  const markerOffer = document.getElementById('marker-user-offer');

  // Let 100% of range bar correspond to 2 * Benchmark
  const avgPos = 50; // market average placed at center
  const offerPos = Math.min(Math.max(Math.round((salary / benchmark) * 50), 10), 90);

  markerAverage.style.left = `${avgPos}%`;
  markerOffer.style.left = `${offerPos}%`;

  if (percentDiff < 0) {
    verdict.innerHTML = `Your offer is <strong style="color: var(--accent-red);">${Math.abs(percentDiff)}% below</strong> the regional benchmark average of ₹${benchmark.toLocaleString()}/mo for ${level} roles. We recommend requesting a counter-offer.`;
  } else {
    verdict.innerHTML = `Your offer is <strong style="color: var(--accent-green);">${percentDiff}% above</strong> the market average of ₹${benchmark.toLocaleString()}/mo. Excellent valuation terms!`;
  }

  // Generate Counter script
  const counterVal = Math.round(Math.max(salary * 1.12, benchmark * 1.05));
  let template = counterOfferScripts[activeTab];
  template = template.replaceAll("[Company]", company)
                     .replaceAll("[Role]", level === "intern" ? "Intern" : "Software Engineer")
                     .replaceAll("[Location]", loc === "bengaluru" ? "Bengaluru" : "Remote")
                     .replaceAll("[Benchmark]", benchmark.toLocaleString())
                     .replaceAll("[CounterOffer]", counterVal.toLocaleString())
                     .replaceAll("[Name]", userProfile.name || "Alex Kim");

  scriptTextarea.value = template;
}

// Render Profile details
function renderProfile() {
  profileAppliedCount.textContent = userProfile.appliedCount;
  
  // Render Skill Badges
  const isEditing = skillsEditor.style.display === "block";
  profileSkillsTags.innerHTML = userProfile.skills.map(skill => {
    return `<span class="skill-tag ${isEditing ? 'deletable' : ''}" data-skill-name="${skill}">${skill}</span>`;
  }).join("");

  // Render Applications Stack
  const appList = appsLimitView ? userProfile.applications.slice(0, 4) : userProfile.applications;
  profileApplicationsList.innerHTML = appList.map(app => {
    return `
      <div class="app-status-row">
        <div class="app-status-left">
          <span class="app-status-role">${app.role}</span>
          <span class="app-status-company">${app.company}</span>
        </div>
        <span class="badge-status ${app.statusClass}">${app.status}</span>
      </div>
    `;
  }).join("");

  appsViewAllBtn.textContent = appsLimitView ? "View all" : "View less";

  // Update Profile Strength Ring
  strengthValText.textContent = `${userProfile.strength}%`;
  const circumference = 150.79;
  const offset = circumference - (userProfile.strength / 100) * circumference;
  progressRingBar.style.strokeDashoffset = offset;

  if (userProfile.hasUploadedResume) {
    strengthTip.textContent = "Your resume is uploaded. Profile is complete and visible!";
    resumeUploadLabel.style.display = "none";
  } else {
    strengthTip.textContent = "Add a resume to reach 100% and get noticed by recruiters.";
    resumeUploadLabel.style.display = "inline-flex";
  }

  // Show/Hide Resume details
  const uploadedResumeCard = document.getElementById('uploaded-resume-card');
  const resumeFilenameText = document.getElementById('resume-filename');
  if (uploadedResumeCard && resumeFilenameText) {
    if (userProfile.hasUploadedResume) {
      uploadedResumeCard.style.display = 'block';
      resumeFilenameText.textContent = userProfile.resumeFilename || 'resume_uploaded.pdf';
    } else {
      uploadedResumeCard.style.display = 'none';
    }
  }

  // Bind Bio
  const bioTextDisplay = document.getElementById('bio-text-display');
  if (bioTextDisplay) {
    bioTextDisplay.textContent = userProfile.bio || 'Describe yourself here. Click Edit to get started!';
  }

  // Bind Education
  const eduSchool = document.getElementById('edu-school');
  const eduDegreeMeta = document.getElementById('edu-degree-meta');
  const eduGpaMeta = document.getElementById('edu-gpa-meta');
  if (eduSchool && eduDegreeMeta && eduGpaMeta) {
    eduSchool.textContent = userProfile.education?.school || 'Enter School';
    eduDegreeMeta.textContent = `${userProfile.education?.degree || 'Enter Degree'} • Class of ${userProfile.education?.year || '2026'}`;
    eduGpaMeta.textContent = `GPA: ${userProfile.education?.gpa || '0.0'} / 4.0`;
  }
}

// Render notifications
function renderNotifications() {
  const list = userProfile.notifications || [];
  const unreadCount = list.filter(n => n.unread).length;

  if (unreadCount > 0) {
    notificationBadgeEl.style.display = "block";
    notificationBadgeEl.textContent = unreadCount;
  } else {
    notificationBadgeEl.style.display = "none";
  }

  if (list.length === 0) {
    notificationListItems.innerHTML = `<div class="notification-empty">No new notifications</div>`;
  } else {
    notificationListItems.innerHTML = list.map(n => {
      return `
        <div class="notification-item ${n.unread ? 'unread' : ''}" data-noti-id="${n.id}">
          <span class="notification-item-text">${n.text}</span>
          <span class="notification-item-time">${n.time}</span>
        </div>
      `;
    }).join("");

    // Notification click trigger mark as read
    document.querySelectorAll('.notification-item').forEach(item => {
      item.addEventListener('click', () => {
        const id = parseInt(item.dataset.notiId);
        const noti = userProfile.notifications.find(n => n.id === id);
        if (noti) {
          noti.unread = false;
          saveUserProfileState();
          renderNotifications();
        }
      });
    });
  }
}

function addNotification(text) {
  if (!userProfile.notifications) userProfile.notifications = [];
  userProfile.notifications.unshift({
    id: Date.now(),
    text: text,
    time: "Just now",
    unread: true
  });
  saveUserProfileState();
  renderNotifications();
}

// Render Feedback desk ticket logs
function renderSupportDesk() {
  const ticketsList = document.getElementById('support-tickets-list');
  if (!ticketsList) return;

  const tickets = userProfile.tickets || [];
  if (tickets.length === 0) {
    ticketsList.innerHTML = `<div class="ticket-row-empty">No tickets logged. Submit the form above.</div>`;
  } else {
    ticketsList.innerHTML = tickets.map(t => {
      return `
        <div class="ticket-row">
          <div>
            <span class="ticket-subject">${t.subject}</span>
            <span class="ticket-cat-badge cat-${t.category}">${t.category}</span>
          </div>
          <span class="ticket-status-open">● Open</span>
        </div>
      `;
    }).join("");
  }
}

// --- 7. JOB DETAILS OVERLAY ACTIONS ---
function openDetailsPage(jobId) {
  selectedJobId = parseInt(jobId);
  const job = jobOpportunities.find(j => j.id === selectedJobId);
  if (!job) return;

  // Set standard details fields
  detailsCategoryBadge.textContent = job.category;
  detailsLogo.className = `details-company-logo ${job.logoClass}`;
  detailsLogo.textContent = job.logoLetter;
  detailsRole.textContent = job.role;
  detailsCompany.textContent = job.company;
  
  detailsSize.textContent = getCompanySize(job.company);
  detailsMatch.textContent = `${job.matchScore}%`;
  detailsCompensation.textContent = job.compensation;
  detailsLocation.textContent = job.location;
  detailsDeadline.textContent = job.deadline;
  detailsType.textContent = job.type;
  detailsWorkStyle.textContent = job.isRemote ? "Remote" : "On-site";
  detailsDescription.textContent = job.about;

  // Render sub-company description sheets
  const compDetails = companiesProfiles.find(c => c.name.toLowerCase() === job.company.toLowerCase());
  const sizeVal = document.getElementById('details-company-size-val');
  const hqVal = document.getElementById('details-company-hq');
  const descVal = document.getElementById('details-company-desc');

  if (compDetails) {
    if (sizeVal) sizeVal.textContent = compDetails.size;
    if (hqVal) hqVal.textContent = compDetails.hq;
    if (descVal) descVal.textContent = compDetails.description;
  } else {
    if (sizeVal) sizeVal.textContent = getCompanySize(job.company);
    if (hqVal) hqVal.textContent = "Bengaluru, India";
    if (descVal) descVal.textContent = `${job.company} is leading tech developments around ${job.category} sectors.`;
  }

  // Populate requirements list
  detailsRequirements.innerHTML = job.requirements.map(req => `<li>${req}</li>`).join("");
  detailsSkillsCloud.innerHTML = job.skills.map(sk => `<span class="skill-tag">${sk}</span>`).join("");

  // Sync bookmark state
  const isSaved = userProfile.savedJobIds.includes(selectedJobId);
  updateDetailsBookmarkIcon(isSaved);

  // Sync application state button
  const alreadyApplied = userProfile.applications.some(a => a.company.toLowerCase() === job.company.toLowerCase() && a.role.toLowerCase() === job.role.toLowerCase());
  setApplyButtonState(alreadyApplied);

  // Reset internal tabs sheets
  document.querySelectorAll('#details-panel-tabs .details-tab-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelector('#details-panel-tabs .details-tab-btn[data-detail-tab="about"]').classList.add('active');
  dtabAbout.style.display = "block";
  dtabRequirements.style.display = "none";
  dtabCompany.style.display = "none";
  dtabTips.style.display = "none";

  // Slide Drawer Open
  pages.details.classList.add('open');
}

function updateDetailsBookmarkIcon(isSaved) {
  const svg = detailsBookmarkBtn.querySelector('svg');
  if (isSaved) {
    svg.setAttribute('fill', 'var(--accent-red)');
    svg.setAttribute('stroke', 'var(--accent-red)');
  } else {
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
  }
}

function setApplyButtonState(hasApplied) {
  if (hasApplied) {
    detailsApplyBtn.textContent = "Application Submitted!";
    detailsApplyBtn.classList.add('btn-applied-success');
    detailsApplyBtn.disabled = true;
  } else {
    detailsApplyBtn.textContent = "Apply Now";
    detailsApplyBtn.classList.remove('btn-applied-success');
    detailsApplyBtn.disabled = false;
  }
}

// --- 8. DYNAMIC APPLICATION MODAL FLOW ---
function openJobApplicationModal() {
  const job = jobOpportunities.find(j => j.id === selectedJobId);
  if (!job) return;

  applyModalTitle.textContent = `Apply to ${job.company}`;
  applyModalSubtitle.textContent = job.role;

  currentModalStep = 1;
  updateApplicationModalStepView();

  // Populate dynamic elements
  // Resume check step
  const resumeBox = document.getElementById('modal-resume-box');
  if (userProfile.hasUploadedResume) {
    resumeBox.innerHTML = `
      <div class="resume-pdf-icon" style="background: rgba(99, 102, 241, 0.1); color: var(--primary-light);">📄</div>
      <div class="resume-meta">
        <h4 id="modal-resume-name">${userProfile.resumeFilename}</h4>
        <span>Linked from your profile strength setup.</span>
      </div>
    `;
  } else {
    resumeBox.innerHTML = `
      <div class="resume-pdf-icon" style="background: rgba(239, 68, 68, 0.1); color: var(--accent-red);">✖</div>
      <div class="resume-meta">
        <h4 style="color: var(--accent-red);">No Resume Uploaded!</h4>
        <span>Please upload a resume below to pass initial screening.</span>
      </div>
    `;
  }

  // Dynamic Screening Questions step
  const questionsContainer = document.getElementById('modal-questions-container');
  const questionsList = job.screeningQuestions || ["Are you authorized to work in this region? (Yes/No)"];
  
  questionsContainer.innerHTML = questionsList.map((q, idx) => {
    return `
      <div class="screening-question-item">
        <label for="modal-question-${idx}">${q}</label>
        <input type="text" id="modal-question-${idx}" placeholder="Type response..." required>
      </div>
    `;
  }).join("");

  // Show Modal backdrop
  applyModal.style.display = "flex";
}

function updateApplicationModalStepView() {
  // Toggle sections
  document.getElementById('apply-step-1').style.display = currentModalStep === 1 ? 'block' : 'none';
  document.getElementById('apply-step-2').style.display = currentModalStep === 2 ? 'block' : 'none';
  document.getElementById('apply-step-3').style.display = currentModalStep === 3 ? 'block' : 'none';

  // Toggle buttons
  applyModalPrevBtn.style.display = currentModalStep === 1 ? 'none' : 'block';
  applyModalNextBtn.textContent = currentModalStep === 3 ? 'Submit Application' : 'Continue';

  // Update progress bars
  const widthPercentage = (currentModalStep / 3) * 100;
  applyModalProgress.style.width = `${widthPercentage}%`;

  document.querySelectorAll('.modal-steps-indicator .modal-step-dot').forEach(dot => {
    const stepVal = parseInt(dot.dataset.step);
    if (stepVal <= currentModalStep) {
      dot.classList.add('active');
    } else {
      dot.classList.remove('active');
    }
  });
}

async function handleApplicationModalSubmission() {
  const job = jobOpportunities.find(j => j.id === selectedJobId);
  if (!job) return;

  const coverLetterText = (modalCoverLetterText && modalCoverLetterText.value) ? modalCoverLetterText.value.trim() : '';
  const targetJobId = job.dbId || job.id;
  let serverAppId = Date.now();
  let syncedToServer = false;

  const headers = getAuthHeaders();
  if (headers) {
    try {
      const res = await fetchWithTimeout(`${getApiBaseUrl()}/applications`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ jobId: targetJobId, coverLetter: coverLetterText })
      }, 15000);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.id) {
        serverAppId = data.id;
        syncedToServer = true;
      } else if (res.status === 400 && data.error) {
        showToast(data.error);
        applyModal.style.display = "none";
        return;
      }
    } catch (err) {
      console.warn("Offline application fallback:", err.message);
    }
  }

  // Also record into local device Company Portal applicants if offline
  if (!syncedToServer) {
    try {
      const appMap = JSON.parse(localStorage.getItem('cp_local_applicants') || '{}');
      const key = String(targetJobId);
      if (!Array.isArray(appMap[key])) appMap[key] = [];
      appMap[key].unshift({
        id: serverAppId,
        name: userProfile.name || 'Student',
        email: userProfile.email || '',
        school: userProfile.education?.school || '',
        gpa: userProfile.gpa || '',
        skills: Array.isArray(userProfile.skills) ? userProfile.skills : [],
        cover_letter: coverLetterText,
        date_applied: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        status: 'Applied'
      });
      localStorage.setItem('cp_local_applicants', JSON.stringify(appMap));
    } catch (e) {}
  }

  // Add application to State applications stack
  userProfile.appliedCount += 1;
  const newApp = {
    id: serverAppId,
    jobId: targetJobId,
    company: job.company,
    role: job.role,
    status: "Applied",
    statusClass: "badge-applied",
    matchScore: job.matchScore,
    dateApplied: "Just now"
  };

  userProfile.applications.unshift(newApp);
  
  // Alert logs activity
  logActivity(`Applied successfully to ${job.company} (${job.role})`);
  addNotification(`Submitted application for ${job.role} at ${job.company}. Check status in dashboard.`);
  
  saveUserProfileState();
  renderAll();

  // Show Success toast feedback
  showToast(syncedToServer
    ? `Application sent to ${job.company}!`
    : `Application to ${job.company} submitted successfully!`);
  
  // Close Modals & drawers
  applyModal.style.display = "none";
  pages.details.classList.remove('open');
  
  // Autocall Recruiter Simulated follow-up message after 6 seconds!
  setTimeout(() => {
    // Check if notifications are enabled
    if (userProfile.notificationsEnabled.chat) {
      addNotification(`${job.company} Recruiter responded to your application.`);
      
      // Auto pre-populate recruiter chat reply in State
      if (!userProfile.chats[job.company]) userProfile.chats[job.company] = [];
      userProfile.chats[job.company].push({
        sender: "recruiter",
        text: `Hi Alex, thanks for submitting your application for the ${job.role} position! Our engineering managers are looking through your resume. Are you available for a chat next week?`
      });
      
      saveUserProfileState();
      renderNotifications();
      renderMessagingSystem();
      
      showToast(`New message alert from ${job.company} Recruiter!`);
    }
  }, 6000);
}

// --- 9. EVENT BINDING & LISTENERS ---
function setupEventListeners() {
  // Tab click selectors
  navTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      e.preventDefault();
      if (tab.classList.contains('logout-btn')) return;
      switchTab(tab.dataset.tab);
    });
  });

  // Mobile slide-out sidebar drawer & topbar
  function closeMobileDrawer() {
    if (sidebarNavEl) sidebarNavEl.classList.remove('mobile-open');
    if (mobileSidebarBackdrop) mobileSidebarBackdrop.classList.remove('open');
  }

  if (mobileDrawerToggle && sidebarNavEl) {
    mobileDrawerToggle.addEventListener('click', (e) => {
      e.preventDefault();
      sidebarNavEl.classList.toggle('mobile-open');
      if (mobileSidebarBackdrop) {
        mobileSidebarBackdrop.classList.toggle('open', sidebarNavEl.classList.contains('mobile-open'));
      }
    });
  }

  if (mobileSidebarBackdrop) {
    mobileSidebarBackdrop.addEventListener('click', closeMobileDrawer);
  }

  if (mobileTopbarProfileBtn) {
    mobileTopbarProfileBtn.addEventListener('click', () => switchTab('profile'));
  }

  // Mobile bottom nav & More drawer
  mobileNavBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      switchTab(btn.dataset.tab);
    });
  });

  if (mobileMoreBtn && mobileMoreBackdrop) {
    mobileMoreBtn.addEventListener('click', (e) => {
      e.preventDefault();
      mobileMoreBackdrop.classList.add('open');
    });
    mobileMoreBackdrop.addEventListener('click', (e) => {
      if (e.target === mobileMoreBackdrop) {
        mobileMoreBackdrop.classList.remove('open');
      }
    });
  }

  if (mobileMoreClose && mobileMoreBackdrop) {
    mobileMoreClose.addEventListener('click', () => {
      mobileMoreBackdrop.classList.remove('open');
    });
  }

  mobileSheetItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      switchTab(item.dataset.tab);
    });
  });

  // Logout helper & buttons (sidebar, mobile drawer, settings page)
  function performLogout(e) {
    if (e) e.preventDefault();
    localStorage.removeItem('hiredup_user');
    localStorage.removeItem('hiredup_token');
    window.location.reload();
  }

  const logoutBtn = document.getElementById('sidebar-logout-btn');
  if (logoutBtn) logoutBtn.addEventListener('click', performLogout);
  const mobileLogoutBtn = document.getElementById('mobile-logout-btn');
  if (mobileLogoutBtn) mobileLogoutBtn.addEventListener('click', performLogout);
  const settingsLogoutBtn = document.getElementById('settings-logout-btn');
  if (settingsLogoutBtn) settingsLogoutBtn.addEventListener('click', performLogout);

  // Search input dashboard
  searchInput.addEventListener('input', (e) => {
    filters.searchQuery = e.target.value;
    if (filters.searchQuery.length > 0) {
      searchClearBtn.style.display = "block";
    } else {
      searchClearBtn.style.display = "none";
    }
    renderDashboardLists();
  });

  searchClearBtn.addEventListener('click', () => {
    searchInput.value = "";
    filters.searchQuery = "";
    searchClearBtn.style.display = "none";
    renderDashboardLists();
  });

  // Toggle filters panel
  filterPanelToggle.addEventListener('click', () => {
    filterPanelToggle.classList.toggle('active');
    filterDropdown.classList.toggle('open');
  });

  // Categories & types tags rows selectors
  filterCategoriesTags.addEventListener('click', (e) => {
    if (e.target.classList.contains('filter-tag')) {
      filterCategoriesTags.querySelectorAll('.filter-tag').forEach(t => t.classList.remove('active'));
      e.target.classList.add('active');
      filters.dashboardCategory = e.target.dataset.category;
      renderDashboardLists();
    }
  });

  filterTypesTags.addEventListener('click', (e) => {
    if (e.target.classList.contains('filter-tag')) {
      filterTypesTags.querySelectorAll('.filter-tag').forEach(t => t.classList.remove('active'));
      e.target.classList.add('active');
      filters.dashboardType = e.target.dataset.type;
      renderDashboardLists();
    }
  });

  filterExperienceTags.addEventListener('click', (e) => {
    if (e.target.classList.contains('filter-tag')) {
      filterExperienceTags.querySelectorAll('.filter-tag').forEach(t => t.classList.remove('active'));
      e.target.classList.add('active');
      filters.dashboardLevel = e.target.dataset.exp;
      renderDashboardLists();
    }
  });

  // Cards details trigger delegator
  document.addEventListener('click', (e) => {
    const jobCard = e.target.closest('.job-row, .match-card');
    const bookmarkBtn = e.target.closest('.bookmark-toggle-btn');
    
    if (bookmarkBtn) {
      e.stopPropagation();
      const jobId = parseInt(bookmarkBtn.dataset.actionId);
      toggleBookmark(jobId);
      return;
    }

    if (jobCard) {
      const jobId = jobCard.dataset.jobId;
      openDetailsPage(jobId);
    }
  });

  // Details drawer bookmark and close btn
  detailsBackBtn.addEventListener('click', () => {
    pages.details.classList.remove('open');
  });

  detailsBookmarkBtn.addEventListener('click', () => {
    if (selectedJobId) {
      toggleBookmark(selectedJobId);
      const isSaved = userProfile.savedJobIds.includes(selectedJobId);
      updateDetailsBookmarkIcon(isSaved);
    }
  });

  // Apply button modal launcher
  detailsApplyBtn.addEventListener('click', () => {
    if (selectedJobId) openJobApplicationModal();
  });

  // Details internal tabs sheet toggles
  if (detailsPanelTabs) {
    detailsPanelTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.details-tab-btn');
      if (!btn) return;
      
      detailsPanelTabs.querySelectorAll('.details-tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const targetTab = btn.dataset.detailTab;
      dtabAbout.style.display = targetTab === "about" ? "block" : "none";
      dtabRequirements.style.display = targetTab === "requirements" ? "block" : "none";
      dtabCompany.style.display = targetTab === "company" ? "block" : "none";
      dtabTips.style.display = targetTab === "tips" ? "block" : "none";
    });
  }

  // Application Modal flows pagination
  applyModalClose.addEventListener('click', () => {
    applyModal.style.display = "none";
  });

  applyModalPrevBtn.addEventListener('click', () => {
    if (currentModalStep > 1) {
      currentModalStep--;
      updateApplicationModalStepView();
    }
  });

  applyModalNextBtn.addEventListener('click', () => {
    if (currentModalStep < 3) {
      // Basic validating on screen questions
      if (currentModalStep === 2) {
        const inputs = modalQuestionsContainer.querySelectorAll('input');
        let allValid = true;
        inputs.forEach(i => {
          if (!i.value.trim()) allValid = false;
        });
        if (!allValid) {
          showToast("Please answer all qualifying questions.");
          return;
        }
      }
      currentModalStep++;
      updateApplicationModalStepView();
    } else {
      handleApplicationModalSubmission();
    }
  });

  // Modal Resume browser inputs
  modalResumeFileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      const file = e.target.files[0];
      userProfile.hasUploadedResume = true;
      userProfile.resumeFilename = file.name;
      userProfile.strength = 100;
      
      saveUserProfileState();
      syncProfileToBackend();
      renderProfile();
      
      // Update modal display box instantly
      const resumeBox = document.getElementById('modal-resume-box');
      resumeBox.innerHTML = `
        <div class="resume-pdf-icon" style="background: rgba(99, 102, 241, 0.1); color: var(--primary-light);">📄</div>
        <div class="resume-meta">
          <h4 id="modal-resume-name">${file.name}</h4>
          <span>Linked from your profile strength setup.</span>
        </div>
      `;
      showToast(`Resume "${file.name}" uploaded successfully!`);
    }
  });

  // Explorer disciplina tabs
  exploreDisciplineTabs.addEventListener('click', (e) => {
    if (e.target.classList.contains('explore-tab')) {
      exploreDisciplineTabs.querySelectorAll('.explore-tab').forEach(t => t.classList.remove('active'));
      e.target.classList.add('active');
      filters.exploreCategory = e.target.dataset.exploreCategory;
      renderExplorePage();
    }
  });

  exploreRemotePill.addEventListener('click', () => {
    exploreRemotePill.classList.toggle('active');
    filters.exploreRemoteOnly = exploreRemotePill.classList.contains('active');
    renderExplorePage();
  });

  trendingSearchesCloud.addEventListener('click', (e) => {
    if (e.target.classList.contains('trend-tag')) {
      const q = e.target.textContent;
      searchInput.value = q;
      filters.searchQuery = q;
      searchClearBtn.style.display = "block";
      switchTab('home');
    }
  });

  locationsCloud.addEventListener('click', (e) => {
    if (e.target.classList.contains('loc-tag')) {
      const loc = e.target.textContent;
      if (loc.toLowerCase() === "remote") {
        switchTab('explore');
        exploreRemotePill.classList.add('active');
        filters.exploreRemoteOnly = true;
        renderExplorePage();
      } else {
        searchInput.value = loc;
        filters.searchQuery = loc;
        searchClearBtn.style.display = "block";
        switchTab('home');
      }
    }
  });

  // Saved redirect
  savedExploreBtn.addEventListener('click', () => switchTab('explore'));
  document.getElementById('home-best-matches-see-all').addEventListener('click', () => switchTab('explore'));
  document.getElementById('sidebar-avatar-trigger').addEventListener('click', () => switchTab('profile'));

  // Profile applications View stack toggle
  appsViewAllBtn.addEventListener('click', () => {
    appsLimitView = !appsLimitView;
    renderProfile();
  });

  // Skills Editing
  skillsEditBtn.addEventListener('click', () => {
    const isEditing = skillsEditor.style.display === "block";
    if (isEditing) {
      skillsEditor.style.display = "none";
      skillsEditBtn.textContent = "Edit";
    } else {
      skillsEditor.style.display = "block";
      skillsEditBtn.textContent = "Done";
    }
    renderProfile();
  });

  addSkillBtn.addEventListener('click', () => addCustomSkill());
  newSkillInput.addEventListener('keydown', (e) => {
    if (e.key === "Enter") addCustomSkill();
  });

  profileSkillsTags.addEventListener('click', (e) => {
    if (skillsEditor.style.display === "block" && e.target.classList.contains('skill-tag')) {
      const skillName = e.target.dataset.skillName;
      userProfile.skills = userProfile.skills.filter(s => s !== skillName);
      renderProfile();
      saveUserProfileState();
      syncProfileToBackend();
    }
  });

  // Resume Profile upload
  resumeFileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      const file = e.target.files[0];
      userProfile.hasUploadedResume = true;
      userProfile.resumeFilename = file.name;
      userProfile.strength = 100;
      
      strengthPanel.style.transform = "scale(1.03)";
      setTimeout(() => strengthPanel.style.transform = "scale(1)", 300);
      
      renderProfile();
      saveUserProfileState();
      syncProfileToBackend();
      showToast(`Resume "${file.name}" uploaded. Profile Strength is 100%!`);
    }
  });

  const deleteResumeBtn = document.getElementById('delete-resume-btn');
  if (deleteResumeBtn) {
    deleteResumeBtn.addEventListener('click', () => {
      userProfile.hasUploadedResume = false;
      userProfile.resumeFilename = "";
      userProfile.strength = 82;
      resumeFileInput.value = "";
      
      renderProfile();
      saveUserProfileState();
      syncProfileToBackend();
      showToast("Resume deleted. Profile strength is 82%.");
    });
  }

  // Bio Editing
  const bioEditBtn = document.getElementById('bio-edit-btn');
  const bioSaveBtn = document.getElementById('bio-save-btn');
  const bioEditForm = document.getElementById('bio-edit-form');
  const editBioTextarea = document.getElementById('edit-bio-textarea');
  const bioTextDisplay = document.getElementById('bio-text-display');

  if (bioEditBtn && bioSaveBtn && bioEditForm) {
    bioEditBtn.addEventListener('click', () => {
      const isEditing = bioEditForm.style.display === 'block';
      if (isEditing) {
        bioEditForm.style.display = 'none';
        bioEditBtn.textContent = 'Edit';
      } else {
        bioEditForm.style.display = 'block';
        editBioTextarea.value = userProfile.bio || '';
        bioEditBtn.textContent = 'Cancel';
      }
    });

    bioSaveBtn.addEventListener('click', () => {
      userProfile.bio = editBioTextarea.value.trim();
      bioTextDisplay.textContent = userProfile.bio;
      bioEditForm.style.display = 'none';
      bioEditBtn.textContent = 'Edit';
      saveUserProfileState();
      syncProfileToBackend();
      showToast("Bio updated successfully.");
    });
  }

  // Education Editing
  const eduEditBtn = document.getElementById('education-edit-btn');
  const eduSaveBtn = document.getElementById('education-save-btn');
  const eduEditForm = document.getElementById('education-edit-form');

  if (eduEditBtn && eduSaveBtn && eduEditForm) {
    eduEditBtn.addEventListener('click', () => {
      const isEditing = eduEditForm.style.display === 'block';
      if (isEditing) {
        eduEditForm.style.display = 'none';
        eduEditBtn.textContent = 'Edit';
      } else {
        eduEditForm.style.display = 'block';
        document.getElementById('edit-edu-school').value = userProfile.education?.school || '';
        document.getElementById('edit-edu-degree').value = userProfile.education?.degree || '';
        document.getElementById('edit-edu-year').value = userProfile.education?.year || '';
        document.getElementById('edit-edu-gpa').value = userProfile.education?.gpa || '';
        eduEditBtn.textContent = 'Cancel';
      }
    });

    eduSaveBtn.addEventListener('click', () => {
      userProfile.education = {
        school: document.getElementById('edit-edu-school').value.trim(),
        degree: document.getElementById('edit-edu-degree').value.trim(),
        year: document.getElementById('edit-edu-year').value.trim(),
        gpa: document.getElementById('edit-edu-gpa').value.trim()
      };
      
      const gpa = parseFloat(userProfile.education.gpa);
      if (!isNaN(gpa)) userProfile.gpa = gpa;

      eduEditForm.style.display = 'none';
      eduEditBtn.textContent = 'Edit';
      renderProfile();
      saveUserProfileState();
      syncProfileToBackend();
      showToast("Education details updated.");
    });
  }

  // Company profile search input listener
  const compSearch = document.getElementById('company-search-input');
  if (compSearch) {
    compSearch.addEventListener('input', (e) => {
      filters.companyQuery = e.target.value;
      renderCompaniesDirectory();
    });
  }

  // Quick Add Company & Job Modal Triggers and Form Submission
  const addCompModal = document.getElementById('add-company-modal');
  const btnAddCompModal = document.getElementById('btn-add-company-modal');
  const addCompModalClose = document.getElementById('add-company-modal-close');
  const addCompForm = document.getElementById('add-company-form');

  if (btnAddCompModal && addCompModal) {
    btnAddCompModal.addEventListener('click', () => {
      addCompModal.style.display = 'flex';
    });
  }

  if (addCompModalClose && addCompModal) {
    addCompModalClose.addEventListener('click', () => {
      addCompModal.style.display = 'none';
    });
  }

  // Close modal when clicking outside the card
  if (addCompModal) {
    addCompModal.addEventListener('click', (e) => {
      if (e.target === addCompModal) {
        addCompModal.style.display = 'none';
      }
    });
  }

  if (addCompForm && addCompModal) {
    addCompForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const companyName = document.getElementById('add-company-name').value.trim();
      const role = document.getElementById('add-company-role').value.trim();
      const location = document.getElementById('add-company-location').value.trim();
      const salary = document.getElementById('add-company-salary').value.trim();
      const category = document.getElementById('add-company-category').value;
      const type = document.getElementById('add-company-type').value;
      const about = document.getElementById('add-company-about').value.trim();

      if (!companyName || !role || !location || !salary) {
        showToast("Please fill in all required fields.");
        return;
      }

      // 1. Frontend In-Memory Update (so it reflects on the student dashboard instantly)
      const newJobId = jobOpportunities.length > 0 ? Math.max(...jobOpportunities.map(j => j.id)) + 1 : 1;
      
      const logoClasses = ['logo-stripe', 'logo-figma', 'logo-linear', 'logo-notion', 'logo-spotify', 'logo-hubspot', 'logo-airbnb'];
      const randomLogoClass = logoClasses[Math.floor(Math.random() * logoClasses.length)];
      const logoLetter = companyName.charAt(0).toUpperCase();

      const newJob = {
        id: newJobId,
        company: companyName,
        role: role,
        category: category,
        type: type,
        location: location,
        isRemote: location.toLowerCase().includes('remote'),
        compensation: salary,
        matchScore: 85, // Default/Placeholder
        posted: "Just now",
        deadline: "Dec 31, 2026",
        level: "Entry",
        logoClass: randomLogoClass,
        logoLetter: logoLetter,
        about: about || `${companyName} is looking for a talented ${role} to join our team in ${location}.`,
        requirements: [
          `Experience as a ${role} or similar role.`,
          "Strong communication and collaborative skills.",
          "Ability to work in a fast-paced environment."
        ],
        skills: [role.split(' ')[0] || "React", "Collaboration"],
        screeningQuestions: [
          "Why are you interested in this role?"
        ]
      };

      // Add to in-memory jobs array
      jobOpportunities.push(newJob);

      // Check if company profile already exists, if not add it
      const exists = companiesProfiles.some(c => c.name.toLowerCase() === companyName.toLowerCase());
      if (!exists) {
        companiesProfiles.push({
          name: companyName,
          size: "11-50 employees",
          hq: location,
          industry: `${category} / Tech`,
          description: about || `${companyName} is a growing team in the ${category} space.`,
          reviews: []
        });
      }

      // Re-render all UI views immediately
      renderAll();

      // Show success toast
      showToast(`${companyName} & "${role}" added successfully!`);
      
      // Close modal and reset form
      addCompModal.style.display = 'none';
      addCompForm.reset();

      // 2. Persist to DB in the background
      try {
        const response = await fetch(`${getApiBaseUrl()}/jobs/quick-add`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            companyName,
            role,
            location,
            salary,
            category,
            type,
            level: 'Entry',
            about: newJob.about
          })
        });

        if (!response.ok) {
          console.warn("Backend quick-add did not complete successfully:", response.statusText);
        } else {
          const result = await response.json();
          // Store the database ID in a separate field to avoid in-memory ID collision (IDs 1-11)
          if (result && result.id) {
            newJob.dbId = result.id;
          }
          console.log("Database quick-add response:", result);
        }
      } catch (err) {
        console.error("Could not sync with backend database:", err.message);
      }
    });
  }

  // Coding Sandbox problems loader
  const probSelect = document.getElementById('sandbox-problem-select');
  const langSelect = document.getElementById('sandbox-lang-select');
  if (probSelect && langSelect) {
    probSelect.addEventListener('change', () => renderInterviewPrep());
    langSelect.addEventListener('change', () => renderInterviewPrep());
  }

  const runCodeBtn = document.getElementById('sandbox-run-btn');
  if (runCodeBtn) {
    runCodeBtn.addEventListener('click', () => runCodingSandboxSimulation());
  }

  // Behavioral Coach analysis triggers
  const analyzeBtn = document.getElementById('behavioral-analyze-btn');
  const quickFillBtn = document.getElementById('behavioral-quick-fill');
  if (analyzeBtn && quickFillBtn) {
    analyzeBtn.addEventListener('click', () => analyzeBehavioralResponse());
    quickFillBtn.addEventListener('click', () => {
      const prompt = document.getElementById('behavioral-prompt-select').value;
      document.getElementById('behavioral-response-text').value = behavioralCoachMockAnswers[prompt] || "";
    });
  }

  // Messaging chat channels selector delegator
  const contactSidebar = document.getElementById('chat-channels-list');
  if (contactSidebar) {
    contactSidebar.addEventListener('click', (e) => {
      const row = e.target.closest('.chat-contact-row');
      if (row) {
        activeMessagingContact = row.dataset.contact;
        renderMessagingSystem();
      }
    });
  }

  const sendMsgBtn = document.getElementById('chat-send-btn');
  const msgInput = document.getElementById('chat-msg-input');
  if (sendMsgBtn && msgInput) {
    sendMsgBtn.addEventListener('click', () => sendChatMessage());
    msgInput.addEventListener('keydown', (e) => {
      if (e.key === "Enter") sendChatMessage();
    });
  }

  // Bind quick reply messaging chips
  const quickReplies = document.getElementById('chat-quick-templates');
  if (quickReplies) {
    quickReplies.addEventListener('click', (e) => {
      if (e.target.classList.contains('quick-reply-tag')) {
        document.getElementById('chat-msg-input').value = e.target.textContent;
        sendChatMessage();
      }
    });
  }

  // Benchmark negotiation forms submit
  const negForm = document.getElementById('negotiation-form');
  if (negForm) {
    negForm.addEventListener('submit', (e) => {
      e.preventDefault();
      renderNegotiationCalculator();
    });
  }

  const scriptTabs = document.getElementById('neg-script-tabs');
  if (scriptTabs) {
    scriptTabs.addEventListener('click', (e) => {
      if (e.target.classList.contains('explore-tab')) {
        scriptTabs.querySelectorAll('.explore-tab').forEach(t => t.classList.remove('active'));
        e.target.classList.add('active');
        renderNegotiationCalculator();
      }
    });
  }

  const copyScriptBtn = document.getElementById('neg-copy-script-btn');
  if (copyScriptBtn) {
    copyScriptBtn.addEventListener('click', () => {
      const text = document.getElementById('neg-script-textarea').value;
      navigator.clipboard.writeText(text).then(() => {
        showToast("Negotiation script copied to clipboard!");
      });
    });
  }

  // Settings Color Theme changes
  document.querySelectorAll('.theme-choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const th = btn.dataset.theme;
      userProfile.theme = th;
      saveUserProfileState();
      initTheme();
      showToast(`Theme changed to ${th}!`);
    });
  });

  // Settings controls
  const exportBtn = document.getElementById('settings-export-btn');
  const resetBtn = document.getElementById('settings-reset-btn');
  
  if (exportBtn && resetBtn) {
    exportBtn.addEventListener('click', () => {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(userProfile, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", "hiredup_job_profile_export.json");
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast("Data history exported successfully!");
    });

    resetBtn.addEventListener('click', () => {
      if (confirm("Are you sure you want to reset all cached data back to initial defaults?")) {
        localStorage.removeItem('hiredup_user_profile_cache');
        localStorage.removeItem('hiredup_user');
        window.location.reload();
      }
    });
  }

  // Support Ticketing form submissions
  const ticketForm = document.getElementById('support-ticket-form');
  if (ticketForm) {
    ticketForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const subject = document.getElementById('ticket-subject').value.trim();
      const category = document.getElementById('ticket-category').value;
      const message = document.getElementById('ticket-message').value.trim();

      userProfile.tickets.unshift({
        id: Date.now(),
        subject: subject,
        category: category,
        message: message,
        status: "Open"
      });

      document.getElementById('ticket-subject').value = "";
      document.getElementById('ticket-message').value = "";

      saveUserProfileState();
      renderSupportDesk();
      showToast("Support ticket logged successfully!");
    });
  }

  // Help FAQ Accordion toggles
  document.querySelectorAll('.faq-question-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.parentElement;
      const isOpen = item.classList.contains('open');
      
      document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
      if (!isOpen) {
        item.classList.add('open');
      }
    });
  });

  // Notificationbell dropdown toggle
  notificationBellBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    notificationDropdownMenu.classList.toggle('open');
  });

  notificationClearAll.addEventListener('click', (e) => {
    e.stopPropagation();
    userProfile.notifications = [];
    saveUserProfileState();
    renderNotifications();
    showToast("Notifications cleared.");
  });

  // Click outside closes dropdown menus
  document.addEventListener('click', () => {
    if (notificationDropdownMenu.classList.contains('open')) {
      notificationDropdownMenu.classList.remove('open');
    }
  });
  
  notificationDropdownMenu.addEventListener('click', (e) => e.stopPropagation());
}

// --- 10. HELPER FUNCTIONS ---
function toggleBookmark(jobId) {
  const index = userProfile.savedJobIds.indexOf(jobId);
  const job = jobOpportunities.find(j => j.id === jobId);
  const targetJobId = job ? (job.dbId || job.id) : jobId;
  const headers = getAuthHeaders();

  if (index !== -1) {
    userProfile.savedJobIds.splice(index, 1);
    delete userProfile.savedJobsNotes[jobId];
    logActivity(`Unbookmarked opportunity`);
    if (headers) {
      fetch(`${getApiBaseUrl()}/saved-jobs/${targetJobId}`, { method: 'DELETE', headers }).catch(() => {});
    }
  } else {
    userProfile.savedJobIds.push(jobId);
    logActivity(`Bookmarked opportunity`);
    if (headers) {
      fetch(`${getApiBaseUrl()}/saved-jobs`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ jobId: targetJobId, notes: userProfile.savedJobsNotes[jobId] || '' })
      }).catch(() => {});
    }
  }
  saveUserProfileState();
  renderDashboardLists();
  renderExplorePage();
  renderSavedJobs();
}

function addCustomSkill() {
  const val = newSkillInput.value.trim();
  if (val && !userProfile.skills.includes(val)) {
    userProfile.skills.push(val);
    newSkillInput.value = "";
    renderProfile();
    saveUserProfileState();
    syncProfileToBackend();
    logActivity(`Added custom skill: ${val}`);
    showToast(`Added custom skill: ${val}`);
  }
}

function formatDeadline(dateStr) {
  return dateStr.split(',')[0];
}

function getCompanySize(company) {
  const sizes = {
    Stripe: "5000+ employees",
    Figma: "1500+ employees",
    Linear: "50+ employees",
    Notion: "800+ employees",
    Spotify: "8000+ employees",
    HubSpot: "6000+ employees",
    GoldmanSachs: "40000+ employees",
    Airbnb: "6000+ employees"
  };
  return sizes[company] || "500+ employees";
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast-notification';
  toast.textContent = message;
  document.body.appendChild(toast);
  
  toast.offsetHeight; // force reflow
  toast.classList.add('show');
  
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      toast.remove();
    }, 400);
  }, 3500);
}
