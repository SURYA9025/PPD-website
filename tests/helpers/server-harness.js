const { spawn } = require('child_process');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitForHealth(baseUrl, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.ok) return;
    } catch (_) {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Test server at ${baseUrl} did not become healthy within ${timeoutMs}ms`);
}

async function startTestServer() {
  const port = await getFreePort();
  const rootDir = path.resolve(__dirname, '..', '..');
  const backendDir = path.join(rootDir, 'backend');
  const tempDbName = `hiredup_test_${process.pid}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.sqlite`;
  const tempDbPath = path.join(backendDir, tempDbName);

  const proc = spawn(process.execPath, ['server.js'], {
    cwd: backendDir,
    env: {
      ...process.env,
      PORT: String(port),
      DATABASE_FILE: tempDbName,
      JWT_SECRET: 'hiredup_automated_test_secret_key_2026_secure',
      NODE_ENV: 'test'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let logs = '';
  proc.stdout.on('data', (d) => { logs += d.toString(); });
  proc.stderr.on('data', (d) => { logs += d.toString(); });

  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await waitForHealth(baseUrl, 15000);
    // Allow seedJobsDatabase() a brief moment to finish initial inserts
    await new Promise((r) => setTimeout(r, 300));
  } catch (err) {
    proc.kill('SIGKILL');
    throw new Error(`${err.message}\nServer logs:\n${logs}`);
  }

  async function stop() {
    if (!proc.killed) {
      proc.kill();
      await new Promise((r) => {
        const timer = setTimeout(r, 2000);
        proc.once('exit', () => {
          clearTimeout(timer);
          r();
        });
      });
    }
    try {
      if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);
    } catch (_) {
      // ignore cleanup lock on Windows
    }
  }

  return { baseUrl, port, rootDir, stop };
}

module.exports = { startTestServer };
