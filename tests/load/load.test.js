const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('../helpers/server-harness');

describe('HiredUp Load & Performance Test Suite (320+ cases)', () => {
  let srv;
  let baseUrl;
  let studentToken;
  let companyToken;
  let postedJobId;

  before(async () => {
    srv = await startTestServer();
    baseUrl = srv.baseUrl;

    const studentReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Load Test Student',
        email: 'loadstudent@example.edu',
        password: 'Password123!'
      })
    }).then((r) => r.json());
    studentToken = studentReg.token;

    const compReg = await fetch(`${baseUrl}/api/company/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'LoadTest Corp',
        email: 'hr@loadtestcorp.com',
        password: 'Password123!',
        industry: 'Software',
        size: '51-200'
      })
    }).then((r) => r.json());
    companyToken = compReg.token;

    const jobRes = await fetch(`${baseUrl}/api/company/jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${companyToken}`
      },
      body: JSON.stringify({
        role: 'Load Engineer Intern',
        category: 'Engineering',
        type: 'Internship',
        location: 'Remote',
        is_remote: true,
        compensation: '₹70,000/mo',
        deadline: 'Dec 31, 2026',
        level: 'Entry',
        about: 'Load test role description',
        requirements: ['Node.js'],
        skills: ['Node.js', 'SQL'],
        screening_questions: ['Experience?']
      })
    }).then((r) => r.json());
    postedJobId = jobRes.id;
  });

  after(async () => {
    if (srv) await srv.stop();
  });

  async function runBurst(url, concurrency, options = {}) {
    const started = performance.now();
    const results = await Promise.all(
      Array.from({ length: concurrency }, () =>
        fetch(url, options).then(async (res) => {
          const text = await res.text();
          return { status: res.status, len: text.length };
        })
      )
    );
    const elapsedMs = performance.now() - started;
    return { results, elapsedMs };
  }

  // 1. Public API & Frontend Static Asset Concurrent Burst Tests (12 endpoints x 10 profiles = 120 cases)
  const publicEndpoints = [
    '/api/health',
    '/api/jobs',
    '/api/jobs/1',
    '/api/jobs/2',
    '/api/jobs/3',
    '/',
    '/company-portal.html',
    '/style.css',
    '/app.js',
    '/company-portal.css',
    '/company-portal.js',
    '/hiredup_logo.png'
  ];
  const concurrencyProfiles = [2, 4, 6, 8, 10, 12, 15, 18, 20, 25];

  for (const ep of publicEndpoints) {
    for (const c of concurrencyProfiles) {
      test(`Load-Public: ${ep} handles ${c} concurrent GET requests cleanly`, async () => {
        const { results, elapsedMs } = await runBurst(`${baseUrl}${ep}`, c);
        assert.equal(results.length, c);
        for (const r of results) {
          assert.equal(r.status, 200);
          assert.ok(r.len > 0);
        }
        assert.ok(elapsedMs < 5000, `Burst took ${elapsedMs.toFixed(1)}ms`);
      });
    }
  }

  // 2. Authenticated Student API Concurrent Load Tests (80 cases)
  const studentWaveSizes = [2, 3, 5, 7, 9, 11, 13, 15, 18, 20];

  for (const c of studentWaveSizes) {
    test(`Load-Student: GET /api/profile x${c} concurrent`, async () => {
      const { results, elapsedMs } = await runBurst(`${baseUrl}/api/profile`, c, {
        headers: { Authorization: `Bearer ${studentToken}` }
      });
      for (const r of results) assert.equal(r.status, 200);
      assert.ok(elapsedMs < 5000);
    });

    test(`Load-Student: PUT /api/profile x${c} concurrent`, async () => {
      const { results, elapsedMs } = await runBurst(`${baseUrl}/api/profile`, c, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`
        },
        body: JSON.stringify({ bio: `Updated bio wave ${c}`, school: 'NIT Test' })
      });
      for (const r of results) assert.equal(r.status, 200);
      assert.ok(elapsedMs < 5000);
    });

    test(`Load-Student: GET /api/applications x${c} concurrent`, async () => {
      const { results } = await runBurst(`${baseUrl}/api/applications`, c, {
        headers: { Authorization: `Bearer ${studentToken}` }
      });
      for (const r of results) assert.equal(r.status, 200);
    });

    test(`Load-Student: GET /api/saved-jobs x${c} concurrent`, async () => {
      const { results } = await runBurst(`${baseUrl}/api/saved-jobs`, c, {
        headers: { Authorization: `Bearer ${studentToken}` }
      });
      for (const r of results) assert.equal(r.status, 200);
    });

    test(`Load-Student: POST /api/saved-jobs upsert x${c} concurrent`, async () => {
      const { results } = await runBurst(`${baseUrl}/api/saved-jobs`, c, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`
        },
        body: JSON.stringify({ jobId: 1, notes: `Load note ${c}` })
      });
      for (const r of results) assert.equal(r.status, 200);
    });

    test(`Load-Student: GET /api/tickets x${c} concurrent`, async () => {
      const { results } = await runBurst(`${baseUrl}/api/tickets`, c, {
        headers: { Authorization: `Bearer ${studentToken}` }
      });
      for (const r of results) assert.equal(r.status, 200);
    });

    test(`Load-Student: GET /api/messages/Stripe x${c} concurrent`, async () => {
      const { results } = await runBurst(`${baseUrl}/api/messages/Stripe`, c, {
        headers: { Authorization: `Bearer ${studentToken}` }
      });
      for (const r of results) assert.equal(r.status, 200);
    });

    test(`Load-Student: GET /api/jobs/:id valid job x${c} concurrent`, async () => {
      const { results } = await runBurst(`${baseUrl}/api/jobs/${postedJobId}`, c);
      for (const r of results) assert.equal(r.status, 200);
    });
  }

  // 3. Company Portal API Concurrent Load Tests (60 cases)
  for (const c of studentWaveSizes) {
    test(`Load-Company: GET /api/company/profile x${c} concurrent`, async () => {
      const { results } = await runBurst(`${baseUrl}/api/company/profile`, c, {
        headers: { Authorization: `Bearer ${companyToken}` }
      });
      for (const r of results) assert.equal(r.status, 200);
    });

    test(`Load-Company: PUT /api/company/profile x${c} concurrent`, async () => {
      const { results } = await runBurst(`${baseUrl}/api/company/profile`, c, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${companyToken}`
        },
        body: JSON.stringify({ description: `High-load description ${c}` })
      });
      for (const r of results) assert.equal(r.status, 200);
    });

    test(`Load-Company: GET /api/company/jobs x${c} concurrent`, async () => {
      const { results } = await runBurst(`${baseUrl}/api/company/jobs`, c, {
        headers: { Authorization: `Bearer ${companyToken}` }
      });
      for (const r of results) assert.equal(r.status, 200);
    });

    test(`Load-Company: GET /api/company/jobs/:id/applicants x${c} concurrent`, async () => {
      const { results } = await runBurst(`${baseUrl}/api/company/jobs/${postedJobId}/applicants`, c, {
        headers: { Authorization: `Bearer ${companyToken}` }
      });
      for (const r of results) assert.equal(r.status, 200);
    });

    test(`Load-Company: PUT /api/company/jobs/:id x${c} concurrent`, async () => {
      const { results } = await runBurst(`${baseUrl}/api/company/jobs/${postedJobId}`, c, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${companyToken}`
        },
        body: JSON.stringify({ compensation: '₹75,000/mo' })
      });
      for (const r of results) assert.equal(r.status, 200);
    });

    test(`Load-Company: POST /api/jobs/quick-add authenticated x${c} sequential-burst`, async () => {
      const { results } = await runBurst(`${baseUrl}/api/jobs/quick-add`, Math.min(c, 5), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${companyToken}`
        },
        body: JSON.stringify({
          role: `QA Burst Role ${c}`,
          location: 'Bengaluru',
          salary: '₹60,000/mo'
        })
      });
      for (const r of results) assert.equal(r.status, 201);
    });
  }

  // 4. Latency, 404 Stability & Mixed Workload Stress Cases (60 cases)
  for (let i = 1; i <= 20; i++) {
    test(`Load-Stress-404: rapid nonexistent job ID lookups #${i} return 404 without 5xx`, async () => {
      const { results } = await runBurst(`${baseUrl}/api/jobs/${999000 + i}`, 10);
      for (const r of results) assert.equal(r.status, 404);
    });
  }

  for (let i = 1; i <= 20; i++) {
    test(`Load-Stress-Mixed: parallel health + jobs + static + profile batch #${i}`, async () => {
      const t0 = performance.now();
      const responses = await Promise.all([
        fetch(`${baseUrl}/api/health`),
        fetch(`${baseUrl}/api/jobs`),
        fetch(`${baseUrl}/`),
        fetch(`${baseUrl}/company-portal.html`),
        fetch(`${baseUrl}/api/profile`, { headers: { Authorization: `Bearer ${studentToken}` } }),
        fetch(`${baseUrl}/api/company/jobs`, { headers: { Authorization: `Bearer ${companyToken}` } })
      ]);
      for (const res of responses) {
        assert.equal(res.status, 200);
        await res.arrayBuffer();
      }
      assert.ok(performance.now() - t0 < 3000);
    });
  }

  for (let i = 1; i <= 20; i++) {
    test(`Load-Stress-P95: sustained 10-request /api/jobs wave #${i} p95 latency < 500ms`, async () => {
      const latencies = [];
      for (let k = 0; k < 10; k++) {
        const s = performance.now();
        const res = await fetch(`${baseUrl}/api/jobs`);
        assert.equal(res.status, 200);
        await res.text();
        latencies.push(performance.now() - s);
      }
      latencies.sort((a, b) => a - b);
      const p95 = latencies[Math.floor(latencies.length * 0.95) - 1] || latencies[latencies.length - 1];
      assert.ok(p95 < 500, `p95 latency was ${p95.toFixed(1)}ms`);
    });
  }
});
