'use strict';

const { spawn } = require('node:child_process');
const http = require('node:http');
const path = require('node:path');
const { config, assertSafeTestEnvironment } = require('../config/env');
const { seedTestDb } = require('./seed-test-db');

function waitForHealth(url, timeoutMs = 12000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const req = http.get(`${url}/api/health`, { timeout: 1500 }, (res) => {
        res.resume();
        if (res.statusCode === 200) return resolve(true);
        retry();
      });
      req.on('error', retry);
      req.on('timeout', () => { req.destroy(); retry(); });
    };
    const retry = () => {
      if (Date.now() - start > timeoutMs) return reject(new Error(`Test server did not start within ${timeoutMs}ms`));
      setTimeout(poll, 250);
    };
    poll();
  });
}

async function startTestServer({ reseed = true } = {}) {
  assertSafeTestEnvironment();
  if (reseed) seedTestDb();

  const serverScript = path.join(config.webRoot, 'server.js');
  const child = spawn(process.execPath, ['--experimental-sqlite', serverScript], {
    cwd: config.webRoot,
    env: {
      ...process.env,
      PORT: String(config.testServerPort),
      HOST: config.testServerHost,
      INKVERSE_DB_PATH: config.testSqlitePath,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  await waitForHealth(config.apiBaseUrl);
  return {
    child,
    stop: () =>
      new Promise((resolve) => {
        if (!child || child.killed || child.exitCode !== null) return resolve();
        child.once('exit', () => resolve());
        child.kill();
        setTimeout(() => {
          try { child.kill('SIGKILL'); } catch {}
          resolve();
        }, 2500);
      }),
  };
}

module.exports = { startTestServer, waitForHealth };
