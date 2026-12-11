/* ============================================================
   HiredUp — Company Portal JavaScript
   ============================================================ */

'use strict';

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

async function fetchWithTimeout(url, options = {}, timeoutMs = 20000) {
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

async function hashPassword(secret) {
  if (window.crypto && window.crypto.subtle && typeof TextEncoder !== 'undefined') {
    const data = new TextEncoder().encode(`hiredup_cp_salt_v1:${secret}`);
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

function getLocalCompanies() {
  try { return JSON.parse(localStorage.getItem('cp_local_companies') || '{}'); } catch (e) { return {}; }
}

function getLocalCompanyJobs() {
  try { return JSON.parse(localStorage.getItem('cp_local_jobs') || '[]'); } catch (e) { return []; }
}

function saveLocalCompanyJobs(jobs) {
  localStorage.setItem('cp_local_jobs', JSON.stringify(jobs));
}

function getLocalApplicantsMap() {
  try { return JSON.parse(localStorage.getItem('cp_local_applicants') || '{}'); } catch (e) { return {}; }
}

function saveLocalApplicantsMap(map) {
  localStorage.setItem('cp_local_applicants', JSON.stringify(map));
}

function isLocalSession() {
  return Boolean(State.token && State.token.startsWith('local_cp_'));
}

// ============================================================
// STATE
// ============================================================
const State = {
  token: null,
  company: null,       // { id, name, email }
  jobs: [],
  currentJobId: null,  // for applicants view
  skillsTags: [],      // for tag input
};

// ============================================================
// INIT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  fetch(`${getApiBaseUrl()}/health`).catch(() => {});
  const saved = localStorage.getItem('cp_token');
  const savedName = localStorage.getItem('cp_name');
  const savedEmail = localStorage.getItem('cp_email');
  if (saved) {
    State.token = saved;
    State.company = { name: savedName, email: savedEmail };
    showApp();
    loadDashboard();
  }

  wireLoginForm();
  wireNavigation();
  wirePostJobForm();
  wireSkillsInput();
  wireLogout();
});

// ============================================================
// AUTH HELPERS
// ============================================================
function getHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${State.token}`
  };
}

async function apiPost(endpoint, body, useAuth = true) {
  const res = await fetchWithTimeout(`${getApiBaseUrl()}${endpoint}`, {
    method: 'POST',
    headers: useAuth
      ? getHeaders()
      : { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }, 25000);
  const data = await res.json().catch(() => ({}));
  if (!res.ok && !data.error) data.error = `Request failed (${res.status})`;
  return data;
}

async function apiGet(endpoint) {
  const res = await fetchWithTimeout(`${getApiBaseUrl()}${endpoint}`, { headers: getHeaders() }, 20000);
  const data = await res.json().catch(() => ({}));
  if (!res.ok && !data.error) data.error = `Request failed (${res.status})`;
  return data;
}

async function apiPut(endpoint, body) {
  const res = await fetchWithTimeout(`${getApiBaseUrl()}${endpoint}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(body)
  }, 20000);
  const data = await res.json().catch(() => ({}));
  if (!res.ok && !data.error) data.error = `Request failed (${res.status})`;
  return data;
}

async function apiDelete(endpoint) {
  const res = await fetchWithTimeout(`${getApiBaseUrl()}${endpoint}`, {
    method: 'DELETE',
    headers: getHeaders()
  }, 20000);
  const data = await res.json().catch(() => ({}));
  if (!res.ok && !data.error) data.error = `Request failed (${res.status})`;
  return data;
}

// ============================================================
// LOGIN / REGISTER
// ============================================================
let isRegisterMode = false;

function wireLoginForm() {
  const form = document.getElementById('cp-login-form');
  const toggleBtn = document.getElementById('cp-toggle-btn');
  const submitBtn = document.getElementById('cp-submit-btn');

  toggleBtn.addEventListener('click', () => {
    isRegisterMode = !isRegisterMode;
    const regFields = document.getElementById('cp-reg-fields');
    const title = document.getElementById('cp-login-title');
    const subtitle = document.getElementById('cp-login-subtitle');
    const toggleText = document.getElementById('cp-toggle-text');

    if (isRegisterMode) {
      regFields.style.display = 'block';
      title.textContent = 'Create Employer Account';
      subtitle.textContent = 'Set up your company profile to start posting jobs';
      submitBtn.textContent = 'Create Account & Continue';
      toggleBtn.textContent = 'Already have an account?';
      toggleText.textContent = '';
    } else {
      regFields.style.display = 'none';
      title.textContent = 'Welcome back';
      subtitle.textContent = 'Sign in to your employer dashboard';
      submitBtn.textContent = 'Sign In';
      toggleBtn.textContent = 'Sign up for free';
      toggleText.textContent = "Don't have an account?";
    }
    hideLoginError();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('cp-email').value.trim().toLowerCase();
    const password = document.getElementById('cp-password').value;

    if (!email || !password) return showLoginError('Please fill in all required fields.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showLoginError('Please enter a valid work email address.');
    if (isRegisterMode && password.length < 6) return showLoginError('Password must be at least 6 characters.');

    const name = isRegisterMode ? document.getElementById('cp-reg-name').value.trim() : '';
    const industry = isRegisterMode ? document.getElementById('cp-reg-industry').value.trim() : '';
    const size = isRegisterMode ? document.getElementById('cp-reg-size').value : '';
    if (isRegisterMode && !name) return showLoginError('Company name is required.');

    submitBtn.disabled = true;
    submitBtn.textContent = isRegisterMode ? 'Creating account...' : 'Signing in...';
    hideLoginError();

    const passwordHash = await hashPassword(password);

    try {
      const data = isRegisterMode
        ? await apiPost('/company/register', { name, email, password, industry, size }, false)
        : await apiPost('/company/login', { email, password }, false);

      if (data.error) {
        if (!isRegisterMode) {
          const companies = getLocalCompanies();
          const localComp = companies[email];
          if (localComp && localComp.createdOffline && localComp.passwordHash === passwordHash) {
            State.token = `local_cp_${email}`;
            State.company = { name: localComp.name, email: localComp.email };
            localStorage.setItem('cp_token', State.token);
            localStorage.setItem('cp_name', localComp.name);
            localStorage.setItem('cp_email', localComp.email);
            showApp();
            loadDashboard();
            return;
          }
        }
        showLoginError(data.error);
        submitBtn.disabled = false;
        submitBtn.textContent = isRegisterMode ? 'Create Account & Continue' : 'Sign In';
        return;
      }

      // Online success
      const companies = getLocalCompanies();
      companies[email] = { name: data.name, email: data.email, passwordHash, createdOffline: false };
      localStorage.setItem('cp_local_companies', JSON.stringify(companies));

      State.token = data.token;
      State.company = { name: data.name, email: data.email };
      localStorage.setItem('cp_token', data.token);
      localStorage.setItem('cp_name', data.name);
      localStorage.setItem('cp_email', data.email);

      if (isRegisterMode) {
        document.getElementById('cp-login-success').style.display = 'block';
        await new Promise(r => setTimeout(r, 700));
      }

      showApp();
      loadDashboard();
    } catch (err) {
      // Offline / mobile-data fallback with strict password check
      const companies = getLocalCompanies();
      const existing = companies[email];

      if (isRegisterMode) {
        if (existing) {
          showLoginError('A company account with this email already exists. Please Sign In.');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Create Account & Continue';
          return;
        }
        companies[email] = { name, email, industry, size, passwordHash, createdOffline: true };
        localStorage.setItem('cp_local_companies', JSON.stringify(companies));

        State.token = `local_cp_${email}`;
        State.company = { name, email };
        localStorage.setItem('cp_token', State.token);
        localStorage.setItem('cp_name', name);
        localStorage.setItem('cp_email', email);

        document.getElementById('cp-login-success').style.display = 'block';
        await new Promise(r => setTimeout(r, 700));
        showApp();
        loadDashboard();
      } else {
        if (!existing) {
          showLoginError('Account not found. Tap "Sign up for free" to create your employer account.');
        } else if (existing.passwordHash !== passwordHash) {
          showLoginError('Incorrect password. Please try again.');
        } else {
          State.token = `local_cp_${email}`;
          State.company = { name: existing.name, email: existing.email };
          localStorage.setItem('cp_token', State.token);
          localStorage.setItem('cp_name', existing.name);
          localStorage.setItem('cp_email', existing.email);
          showApp();
          loadDashboard();
        }
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In';
      }
    }
  });
}

function showLoginError(msg) {
  const el = document.getElementById('cp-login-alert');
  document.getElementById('cp-login-alert-text').textContent = msg;
  el.style.display = 'block';
}

function hideLoginError() {
  document.getElementById('cp-login-alert').style.display = 'none';
  document.getElementById('cp-login-success').style.display = 'none';
}

// ============================================================
// APP SHOW / HIDE
// ============================================================
function showApp() {
  document.getElementById('cp-login-container').style.display = 'none';
  document.getElementById('cp-app-layout').style.display = 'flex';
  // Update sidebar footer
  if (State.company) {
    document.getElementById('cp-sidebar-company-name').textContent = State.company.name;
    document.getElementById('cp-sidebar-avatar').textContent = State.company.name.charAt(0).toUpperCase();
  }
}

function showLogin() {
  document.getElementById('cp-login-container').style.display = 'flex';
  document.getElementById('cp-app-layout').style.display = 'none';
}

// ============================================================
// NAVIGATION
// ============================================================
function wireNavigation() {
  document.querySelectorAll('[data-cp-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.cpTab;
      switchTab(tab);
    });
  });

  document.getElementById('cp-back-to-listings').addEventListener('click', () => {
    switchTab('my-jobs');
    hideApplicantsNav();
  });

  document.getElementById('cp-dash-post-btn').addEventListener('click', () => switchTab('post-job'));
  document.getElementById('cp-dash-empty-post-btn').addEventListener('click', () => switchTab('post-job'));
  document.getElementById('cp-listings-post-btn').addEventListener('click', () => switchTab('post-job'));
  document.getElementById('cp-listings-empty-btn').addEventListener('click', () => switchTab('post-job'));
}

function switchTab(tab) {
  // Hide all pages
  document.querySelectorAll('.app-page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('[data-cp-tab]').forEach(b => b.classList.remove('active'));

  // Show target
  const page = document.getElementById(`cp-page-${tab}`);
  if (page) page.classList.add('active');
  const navBtn = document.querySelector(`[data-cp-tab="${tab}"]`);
  if (navBtn) navBtn.classList.add('active');

  // Load data
  if (tab === 'dashboard') loadDashboard();
  if (tab === 'my-jobs') loadMyListings();
  if (tab === 'post-job') {
    // Reset form if not editing
    const editId = document.getElementById('cp-edit-job-id').value;
    if (!editId) resetPostJobForm();
  }
}

// ============================================================
// LOGOUT
// ============================================================
function wireLogout() {
  function doLogout() {
    localStorage.removeItem('cp_token');
    localStorage.removeItem('cp_name');
    localStorage.removeItem('cp_email');
    State.token = null;
    State.company = null;
    State.jobs = [];
    showLogin();
    document.getElementById('cp-login-form').reset();
    isRegisterMode = false;
    document.getElementById('cp-reg-fields').style.display = 'none';
    document.getElementById('cp-login-title').textContent = 'Welcome back';
    document.getElementById('cp-submit-btn').textContent = 'Sign In';
    document.getElementById('cp-toggle-btn').textContent = 'Sign up for free';
    document.getElementById('cp-toggle-text').textContent = "Don't have an account?";
    hideLoginError();
  }
  document.getElementById('cp-logout-btn').addEventListener('click', doLogout);
  const mobileLogoutBtn = document.getElementById('cp-mobile-logout-btn');
  if (mobileLogoutBtn) mobileLogoutBtn.addEventListener('click', doLogout);
}

// ============================================================
// DASHBOARD
// ============================================================
async function fetchCompanyJobsAndApplicants() {
  if (!isLocalSession()) {
    try {
      const jobs = await apiGet('/company/jobs');
      if (!jobs.error && Array.isArray(jobs)) {
        const applicantCounts = await Promise.all(
          jobs.map(j => apiGet(`/company/jobs/${j.id}/applicants`).then(a => Array.isArray(a) ? a : []))
        );
        return { jobs, applicantCounts };
      }
    } catch (e) {
      // fall back to local jobs below
    }
  }
  const ownerEmail = (State.company?.email || '').toLowerCase();
  const localJobs = getLocalCompanyJobs().filter(j => (j.ownerEmail || '').toLowerCase() === ownerEmail);
  const appMap = getLocalApplicantsMap();
  const applicantCounts = localJobs.map(j => Array.isArray(appMap[j.id]) ? appMap[j.id] : []);
  return { jobs: localJobs, applicantCounts };
}

async function loadDashboard() {
  if (!State.token) return;
  document.getElementById('cp-dashboard-welcome').textContent =
    `Welcome back, ${State.company.name} — here's your hiring overview`;

  try {
    const { jobs, applicantCounts } = await fetchCompanyJobsAndApplicants();
    State.jobs = jobs;

    let totalApplicants = 0, totalInterviews = 0, totalOffers = 0;
    applicantCounts.forEach(apps => {
      totalApplicants += apps.length;
      totalInterviews += apps.filter(a => a.status === 'Interview').length;
      totalOffers += apps.filter(a => a.status === 'Offer').length;
    });

    document.getElementById('cp-stat-jobs').textContent = jobs.length;
    document.getElementById('cp-stat-applicants').textContent = totalApplicants;
    document.getElementById('cp-stat-interviews').textContent = totalInterviews;
    document.getElementById('cp-stat-offers').textContent = totalOffers;

    // Recent listings (last 3)
    const container = document.getElementById('cp-dash-jobs-list');
    const emptyEl = document.getElementById('cp-dash-empty');
    if (jobs.length === 0) {
      emptyEl.style.display = 'flex';
      return;
    }
    emptyEl.style.display = 'none';

    const recent = jobs.slice(0, 3);
    container.innerHTML = '';
    const table = document.createElement('table');
    table.className = 'jobs-table';
    table.innerHTML = `<thead><tr>
      <th>Role</th><th>Type</th><th>Deadline</th>
      <th>Applicants</th><th>Actions</th>
    </tr></thead>`;
    const tbody = document.createElement('tbody');
    recent.forEach((job, i) => {
      const count = applicantCounts[jobs.indexOf(job)]?.length || 0;
      tbody.innerHTML += buildJobTableRow(job, count, false);
    });
    table.appendChild(tbody);
    container.appendChild(table);
    attachTableRowListeners(container, applicantCounts, jobs);

  } catch (e) {
    console.error('Dashboard load error:', e);
  }
}

// ============================================================
// MY LISTINGS
// ============================================================
async function loadMyListings() {
  if (!State.token) return;
  try {
    const { jobs, applicantCounts } = await fetchCompanyJobsAndApplicants();
    State.jobs = jobs;

    const countEl = document.getElementById('cp-listings-count');
    const emptyEl = document.getElementById('cp-listings-empty');
    const table = document.getElementById('cp-jobs-table');
    const tbody = document.getElementById('cp-jobs-table-body');

    if (jobs.length === 0) {
      countEl.textContent = 'No listings posted yet';
      emptyEl.style.display = 'flex';
      table.style.display = 'none';
      return;
    }

    emptyEl.style.display = 'none';
    table.style.display = 'table';
    countEl.textContent = `${jobs.length} listing${jobs.length !== 1 ? 's' : ''} posted`;

    tbody.innerHTML = '';
    jobs.forEach((job, i) => {
      const count = applicantCounts[i]?.length || 0;
      tbody.innerHTML += buildJobTableRow(job, count, true);
    });

    attachTableRowListeners(document.getElementById('cp-page-my-jobs'), applicantCounts, jobs);
  } catch (e) {
    console.error('Listings load error:', e);
  }
}

function buildJobTableRow(job, applicantCount, showLocation = true) {
  const typeClass = {
    'Full-time': 'fulltime',
    'Part-time': 'parttime',
    'Co-op': 'coop',
    'Internship': '',
    'Contract': 'parttime'
  }[job.type] || '';
  const remoteTag = job.is_remote ? ' <span style="font-size:0.72rem;color:var(--accent);">🌐 Remote</span>' : '';
  return `<tr>
    <td>
      <div class="role-cell">${escHtml(job.role)}</div>
      <div class="role-meta">${escHtml(job.company)} · ${escHtml(job.compensation)}</div>
    </td>
    <td><span class="type-badge ${typeClass}">${escHtml(job.type)}</span></td>
    ${showLocation ? `<td>${escHtml(job.location)}${remoteTag}</td>` : ''}
    <td style="color:var(--text-secondary); font-size:0.85rem;">${escHtml(job.deadline)}</td>
    <td>
      <div class="applicants-count">
        <span>${applicantCount}</span> applicant${applicantCount !== 1 ? 's' : ''}
      </div>
    </td>
    <td>
      <div class="actions-cell">
        <button class="btn btn-secondary btn-sm view-applicants-btn" data-job-id="${job.id}" data-job-role="${escHtml(job.role)}">
          👥 View
        </button>
        <button class="btn btn-secondary btn-sm edit-job-btn" data-job-id="${job.id}">
          ✏️ Edit
        </button>
        <button class="btn btn-danger btn-sm delete-job-btn" data-job-id="${job.id}">
          🗑️
        </button>
      </div>
    </td>
  </tr>`;
}

function attachTableRowListeners(container, applicantCounts, jobs) {
  container.querySelectorAll('.view-applicants-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      openApplicantsView(btn.dataset.jobId, btn.dataset.jobRole);
    });
  });
  container.querySelectorAll('.edit-job-btn').forEach(btn => {
    btn.addEventListener('click', () => editJob(btn.dataset.jobId));
  });
  container.querySelectorAll('.delete-job-btn').forEach(btn => {
    btn.addEventListener('click', () => deleteJob(btn.dataset.jobId));
  });
}

// ============================================================
// APPLICANTS VIEW
// ============================================================
async function openApplicantsView(jobId, jobRole) {
  State.currentJobId = jobId;

  // Switch to applicants page
  document.querySelectorAll('.app-page').forEach(p => p.classList.remove('active'));
  document.getElementById('cp-page-applicants').classList.add('active');
  document.querySelectorAll('[data-cp-tab]').forEach(b => b.classList.remove('active'));

  // Show applicants nav item
  const navApplicants = document.getElementById('cp-nav-applicants');
  navApplicants.style.display = 'flex';
  navApplicants.classList.add('active');

  document.getElementById('cp-applicants-title').textContent = `Applicants — ${jobRole}`;

  const list = document.getElementById('cp-applicants-list');
  const emptyEl = document.getElementById('cp-applicants-empty');
  list.innerHTML = '<div style="color:var(--text-muted);padding:20px;">Loading applicants...</div>';
  emptyEl.style.display = 'none';

  try {
    let applicants;
    if (!isLocalSession()) {
      try {
        applicants = await apiGet(`/company/jobs/${jobId}/applicants`);
      } catch (e) {
        applicants = null;
      }
    }
    if (!applicants || applicants.error) {
      const appMap = getLocalApplicantsMap();
      applicants = Array.isArray(appMap[jobId]) ? appMap[jobId] : [];
    }

    document.getElementById('cp-applicants-count-badge').textContent =
      `${applicants.length} applicant${applicants.length !== 1 ? 's' : ''}`;
    document.getElementById('cp-applicants-sub').textContent =
      `Review and update candidate pipeline stages for ${jobRole}`;

    if (applicants.length === 0) {
      list.innerHTML = '';
      emptyEl.style.display = 'flex';
      return;
    }

    // Show badge count in nav
    const badge = document.getElementById('cp-applicants-nav-badge');
    badge.style.display = 'inline-block';
    badge.textContent = applicants.length;

    list.innerHTML = '';
    applicants.forEach(app => {
      list.appendChild(buildApplicantCard(app, jobId));
    });
  } catch (e) {
    list.innerHTML = `<div class="empty-state"><p>Failed to load applicants. Check server connection.</p></div>`;
  }
}

function buildApplicantCard(app, jobId) {
  const initials = app.name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
  const skills = Array.isArray(app.skills) ? app.skills : [];

  const statusColors = {
    Applied: 'var(--status-applied)',
    'In Review': 'var(--status-review)',
    Interview: 'var(--status-interview)',
    Offer: 'var(--status-offer)',
    Rejected: 'var(--status-rejected)'
  };

  const card = document.createElement('div');
  card.className = 'applicant-card';
  card.innerHTML = `
    <div class="applicant-avatar">${initials}</div>
    <div class="applicant-info">
      <div class="applicant-name">${escHtml(app.name)}</div>
      <div class="applicant-meta">
        ${escHtml(app.email)} · ${escHtml(app.school || 'School not listed')} · GPA: ${app.gpa || 'N/A'}
        <span style="margin-left:8px; color:var(--text-muted);">Applied: ${escHtml(app.date_applied)}</span>
      </div>
      ${skills.length > 0 ? `<div class="applicant-skills">${skills.map(s => `<span class="applicant-skill-tag">${escHtml(s)}</span>`).join('')}</div>` : ''}
      ${app.cover_letter ? `<div class="applicant-cover">"${escHtml(app.cover_letter)}"</div>` : ''}
    </div>
    <div class="applicant-status-controls">
      <select class="status-select" data-app-id="${app.id}" data-job-id="${jobId}">
        <option ${app.status === 'Applied' ? 'selected' : ''}>Applied</option>
        <option ${app.status === 'In Review' ? 'selected' : ''}>In Review</option>
        <option ${app.status === 'Interview' ? 'selected' : ''}>Interview</option>
        <option ${app.status === 'Offer' ? 'selected' : ''}>Offer</option>
        <option ${app.status === 'Rejected' ? 'selected' : ''}>Rejected</option>
      </select>
      <span style="font-size:0.75rem; color:${statusColors[app.status] || 'var(--text-muted)'};">
        <span class="status-dot" style="background:${statusColors[app.status] || 'var(--text-muted)'}; display:inline-block; width:7px; height:7px; border-radius:50%; margin-right:4px;"></span>
        ${escHtml(app.status)}
      </span>
    </div>
  `;

  const select = card.querySelector('.status-select');
  select.addEventListener('change', async () => {
    const newStatus = select.value;
    let result = { ok: true };
    if (!isLocalSession()) {
      try {
        result = await apiPut(`/company/applicants/${app.id}`, { status: newStatus, jobId: parseInt(jobId) });
      } catch (e) {
        result = { ok: true };
      }
    }
    if (result.error) {
      showToast('❌ ' + result.error, 'error');
      select.value = app.status; // revert
    } else {
      const appMap = getLocalApplicantsMap();
      if (Array.isArray(appMap[jobId])) {
        const target = appMap[jobId].find(a => String(a.id) === String(app.id));
        if (target) target.status = newStatus;
        saveLocalApplicantsMap(appMap);
      }
      app.status = newStatus;
      const statusSpan = card.querySelector('.applicant-status-controls span');
      statusSpan.style.color = statusColors[newStatus] || 'var(--text-muted)';
      statusSpan.innerHTML = `<span class="status-dot" style="background:${statusColors[newStatus]}; display:inline-block; width:7px; height:7px; border-radius:50%; margin-right:4px;"></span>${newStatus}`;
      showToast(`✅ Status updated to "${newStatus}"`, 'success');
    }
  });

  return card;
}

function hideApplicantsNav() {
  const navApplicants = document.getElementById('cp-nav-applicants');
  navApplicants.style.display = 'none';
  document.getElementById('cp-applicants-nav-badge').style.display = 'none';
}

// ============================================================
// POST / EDIT JOB FORM
// ============================================================
function wirePostJobForm() {
  const form = document.getElementById('cp-post-job-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = document.getElementById('cp-edit-job-id').value;
    const submitBtn = document.getElementById('cp-post-submit-btn');

    // Gather requirements
    const reqInputs = document.querySelectorAll('#pj-requirements-list .dynamic-item input');
    const requirements = Array.from(reqInputs).map(i => i.value.trim()).filter(Boolean);

    // Gather screening questions
    const qInputs = document.querySelectorAll('#pj-questions-list .dynamic-item input');
    const screening_questions = Array.from(qInputs).map(i => i.value.trim()).filter(Boolean);

    // Gather skills
    const skills = State.skillsTags;

    const payload = {
      role: document.getElementById('pj-role').value.trim(),
      category: document.getElementById('pj-category').value,
      type: document.getElementById('pj-type').value,
      level: document.getElementById('pj-level').value,
      location: document.getElementById('pj-location').value.trim(),
      compensation: document.getElementById('pj-compensation').value.trim(),
      deadline: document.getElementById('pj-deadline').value.trim(),
      is_remote: document.getElementById('pj-remote').checked,
      about: document.getElementById('pj-about').value.trim(),
      requirements,
      skills,
      screening_questions
    };

    if (!payload.role || !payload.category || !payload.type || !payload.level || !payload.location || !payload.compensation || !payload.deadline || !payload.about) {
      showToast('❌ Please fill in all required fields.', 'error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = editId ? 'Saving changes...' : 'Publishing...';

    try {
      let result = null;
      if (!isLocalSession()) {
        try {
          result = editId
            ? await apiPut(`/company/jobs/${editId}`, payload)
            : await apiPost('/company/jobs', payload);
        } catch (netErr) {
          result = null;
        }
      }

      if (!result) {
        const localJobs = getLocalCompanyJobs();
        if (editId) {
          const idx = localJobs.findIndex(j => String(j.id) === String(editId));
          if (idx !== -1) {
            localJobs[idx] = { ...localJobs[idx], ...payload };
          }
        } else {
          localJobs.unshift({
            id: Date.now(),
            company: State.company?.name || 'Employer',
            ownerEmail: (State.company?.email || '').toLowerCase(),
            ...payload
          });
        }
        saveLocalCompanyJobs(localJobs);
        result = { message: 'Saved locally' };
      }

      if (result.error) {
        showToast('❌ ' + result.error, 'error');
      } else {
        showToast(editId ? '✅ Job listing updated!' : '🎉 Job listing published successfully!', 'success');
        resetPostJobForm();
        switchTab('my-jobs');
      }
    } catch (err) {
      showToast('❌ Could not save job listing.', 'error');
    }

    submitBtn.disabled = false;
    submitBtn.textContent = 'Publish Job Listing';
  });
}

async function editJob(jobId) {
  const job = State.jobs.find(j => j.id == jobId);
  if (!job) {
    showToast('❌ Job not found.', 'error');
    return;
  }

  switchTab('post-job');

  // Set edit mode header
  document.getElementById('cp-post-job-title').textContent = 'Edit Job Listing';
  document.getElementById('cp-edit-job-id').value = jobId;
  document.getElementById('cp-cancel-edit-btn').style.display = 'inline-flex';
  document.getElementById('cp-post-submit-btn').textContent = '💾 Save Changes';

  // Populate form fields
  document.getElementById('pj-role').value = job.role;
  document.getElementById('pj-category').value = job.category;
  document.getElementById('pj-type').value = job.type;
  document.getElementById('pj-level').value = job.level;
  document.getElementById('pj-location').value = job.location;
  document.getElementById('pj-compensation').value = job.compensation;
  document.getElementById('pj-deadline').value = job.deadline;
  document.getElementById('pj-remote').checked = job.is_remote;
  document.getElementById('pj-about').value = job.about;

  // Requirements
  const reqList = document.getElementById('pj-requirements-list');
  reqList.innerHTML = '';
  const reqs = Array.isArray(job.requirements) ? job.requirements : [];
  if (reqs.length === 0) reqs.push('');
  reqs.forEach(r => {
    const item = buildDynamicItem(r, 'Add a requirement...');
    reqList.appendChild(item);
  });

  // Skills tags
  State.skillsTags = Array.isArray(job.skills) ? [...job.skills] : [];
  renderSkillsTags();

  // Screening questions
  const qList = document.getElementById('pj-questions-list');
  qList.innerHTML = '';
  const qs = Array.isArray(job.screening_questions) ? job.screening_questions : [];
  if (qs.length === 0) qs.push('');
  qs.forEach(q => {
    const item = buildDynamicItem(q, 'Enter a screening question...');
    qList.appendChild(item);
  });

  // Scroll to top
  document.getElementById('cp-page-post-job').querySelector('.page-scrollable').scrollTop = 0;
}

function cancelEdit() {
  resetPostJobForm();
  switchTab('my-jobs');
}

function resetPostJobForm() {
  document.getElementById('cp-post-job-form').reset();
  document.getElementById('cp-edit-job-id').value = '';
  document.getElementById('cp-post-job-title').textContent = 'Post a New Job';
  document.getElementById('cp-cancel-edit-btn').style.display = 'none';
  document.getElementById('cp-post-submit-btn').textContent = 'Publish Job Listing';

  // Reset requirements
  const reqList = document.getElementById('pj-requirements-list');
  reqList.innerHTML = '';
  reqList.appendChild(buildDynamicItem('', 'e.g. Currently pursuing a degree in Computer Science or related field'));

  // Reset questions
  const qList = document.getElementById('pj-questions-list');
  qList.innerHTML = '';
  qList.appendChild(buildDynamicItem('', 'e.g. What is your current GPA?'));

  // Reset skills
  State.skillsTags = [];
  renderSkillsTags();
}

async function deleteJob(jobId) {
  const job = State.jobs.find(j => j.id == jobId);
  const roleName = job ? job.role : 'this listing';
  if (!confirm(`Are you sure you want to delete "${roleName}"? This cannot be undone.`)) return;

  try {
    let result = null;
    if (!isLocalSession()) {
      try {
        result = await apiDelete(`/company/jobs/${jobId}`);
      } catch (e) {
        result = null;
      }
    }
    if (!result) {
      const remaining = getLocalCompanyJobs().filter(j => String(j.id) !== String(jobId));
      saveLocalCompanyJobs(remaining);
      result = { message: 'Deleted' };
    }
    if (result.error) {
      showToast('❌ ' + result.error, 'error');
    } else {
      showToast('🗑️ Job listing deleted.', 'success');
      loadMyListings();
      loadDashboard();
    }
  } catch (e) {
    showToast('❌ Could not delete job.', 'error');
  }
}

// ============================================================
// DYNAMIC LIST HELPERS
// ============================================================
function buildDynamicItem(value, placeholder) {
  const div = document.createElement('div');
  div.className = 'dynamic-item';
  div.innerHTML = `
    <input type="text" placeholder="${placeholder}" value="${escHtml(value)}">
    <button type="button" class="remove-item-btn" onclick="removeDynamicItem(this)">×</button>
  `;
  return div;
}

function addDynamicItem(listId, placeholder) {
  const list = document.getElementById(listId);
  const item = buildDynamicItem('', placeholder);
  list.appendChild(item);
  item.querySelector('input').focus();
}

function removeDynamicItem(btn) {
  const list = btn.parentElement.parentElement;
  if (list.children.length <= 1) {
    btn.parentElement.querySelector('input').value = '';
    return;
  }
  btn.parentElement.remove();
}

// ============================================================
// SKILLS TAG INPUT
// ============================================================
function wireSkillsInput() {
  const input = document.getElementById('pj-skills-input');
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkillTag(input.value.trim());
    } else if (e.key === 'Backspace' && input.value === '' && State.skillsTags.length > 0) {
      State.skillsTags.pop();
      renderSkillsTags();
    }
  });
  input.addEventListener('blur', () => {
    if (input.value.trim()) addSkillTag(input.value.trim());
  });
}

function addSkillTag(tag) {
  const input = document.getElementById('pj-skills-input');
  tag = tag.replace(/,/g, '').trim();
  if (!tag || State.skillsTags.includes(tag)) {
    input.value = '';
    return;
  }
  State.skillsTags.push(tag);
  renderSkillsTags();
  input.value = '';
}

function removeSkillTag(tag) {
  State.skillsTags = State.skillsTags.filter(t => t !== tag);
  renderSkillsTags();
}

function renderSkillsTags() {
  const area = document.getElementById('pj-skills-area');
  const input = document.getElementById('pj-skills-input');
  // Remove all existing pill tags
  area.querySelectorAll('.skill-tag-pill').forEach(el => el.remove());
  // Insert pills before the input
  State.skillsTags.forEach(tag => {
    const pill = document.createElement('span');
    pill.className = 'skill-tag-pill';
    pill.innerHTML = `${escHtml(tag)}<button type="button" onclick="removeSkillTag('${escHtml(tag)}')">×</button>`;
    area.insertBefore(pill, input);
  });
  document.getElementById('pj-skills-data').value = JSON.stringify(State.skillsTags);
}

// ============================================================
// TOAST NOTIFICATIONS
// ============================================================
function showToast(message, type = 'success') {
  const container = document.getElementById('cp-toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'toast-out 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ============================================================
// UTILITIES
// ============================================================
function escHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ============================================================
// GLOBAL HELPERS (called from inline onclick in HTML)
// ============================================================
window.addDynamicItem = addDynamicItem;
window.removeDynamicItem = removeDynamicItem;
window.removeSkillTag = removeSkillTag;
window.cancelEdit = cancelEdit;
