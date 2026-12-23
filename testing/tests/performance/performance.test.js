'use strict';

const autocannon = require('autocannon');
const axios = require('axios');
const { expect } = require('chai');
const { config } = require('../../config/env');
const { saveEvidence } = require('../../utilities/helpers');

const perfResults = [];

function runBench(id, label, opts) {
  return new Promise((resolve, reject) => {
    const inst = autocannon(
      {
        url: `${config.apiBaseUrl}${opts.path}`,
        connections: opts.connections || 5,
        duration: opts.duration || 2,
        method: opts.method || 'GET',
        headers: opts.headers || {},
        timeout: 10,
      },
      (err, result) => {
        if (err) return reject(err);
        const errorRate = result.requests.total > 0 ? (result.errors + result.non2xx) / result.requests.total : 1;
        const summary = {
          id,
          label,
          path: opts.path,
          connections: opts.connections || 5,
          durationSec: opts.duration || 2,
          totalRequests: result.requests.total,
          rpsAvg: Math.round(result.requests.average),
          latencyAvgMs: Number(result.latency.average.toFixed(2)),
          latencyMinMs: result.latency.min,
          latencyMaxMs: result.latency.max,
          p50Ms: result.latency.p50,
          p95Ms: result.latency.p97_5,
          p99Ms: result.latency.p99,
          errorCount: result.errors + result.non2xx,
          errorRate: Number((errorRate * 100).toFixed(2)),
          throughputBytesPerSec: Math.round(result.throughput.average),
          thresholdP95Ms: opts.maxP95 || config.perfMaxP95Ms,
          thresholdPassed: result.latency.p97_5 <= (opts.maxP95 || config.perfMaxP95Ms) && errorRate <= config.perfMaxErrorRate,
        };
        perfResults.push(summary);
        resolve(summary);
      }
    );
    autocannon.track(inst, { renderProgressBar: false });
  });
}

describe('Performance and Load Testing Suite (Bounded Local Autocannon)', function () {
  this.timeout(60000);
  let readerToken = '';

  before(async function () {
    const r = await axios.post(`${config.apiBaseUrl}/api/auth/login`, {
      username: config.users.reader.username,
      password: config.users.reader.password,
    });
    readerToken = r.data.token;
  });

  after(function () {
    saveEvidence('performance', 'performance-summary.json', perfResults);
  });

  it('[PERF-001] Health endpoint single-connection cold baseline', async function () {
    const s = await runBench('PERF-001', 'Health Baseline (c=1)', { path: '/api/health', connections: 1, duration: 2, maxP95: 300 });
    expect(s.thresholdPassed).to.equal(true);
    this.actual = `${s.rpsAvg} req/s | avg ${s.latencyAvgMs}ms | p95 ${s.p95Ms}ms`;
  });

  it('[PERF-002] Health endpoint moderate concurrency (c=10)', async function () {
    const s = await runBench('PERF-002', 'Health Concurrent (c=10)', { path: '/api/health', connections: 10, duration: 2, maxP95: 500 });
    expect(s.thresholdPassed).to.equal(true);
    this.actual = `${s.rpsAvg} req/s | avg ${s.latencyAvgMs}ms | p95 ${s.p95Ms}ms`;
  });

  it('[PERF-003] Genres endpoint read throughput', async function () {
    const s = await runBench('PERF-003', 'GET /api/genres (c=5)', { path: '/api/genres', connections: 5, duration: 2, maxP95: 500 });
    expect(s.thresholdPassed).to.equal(true);
    this.actual = `${s.rpsAvg} req/s | avg ${s.latencyAvgMs}ms | p95 ${s.p95Ms}ms`;
  });

  it('[PERF-004] Covers gallery metadata endpoint throughput', async function () {
    const s = await runBench('PERF-004', 'GET /api/covers (c=5)', { path: '/api/covers', connections: 5, duration: 2, maxP95: 600 });
    expect(s.thresholdPassed).to.equal(true);
    this.actual = `${s.rpsAvg} req/s | avg ${s.latencyAvgMs}ms | p95 ${s.p95Ms}ms`;
  });

  it('[PERF-005] Homepage composite API (c=5)', async function () {
    const s = await runBench('PERF-005', 'GET /api/homepage (c=5)', { path: '/api/homepage', connections: 5, duration: 2, maxP95: 1000 });
    expect(s.thresholdPassed).to.equal(true);
    this.actual = `${s.rpsAvg} req/s | avg ${s.latencyAvgMs}ms | p95 ${s.p95Ms}ms`;
  });

  it('[PERF-006] Authenticated Homepage API with continue reading (c=5)', async function () {
    const s = await runBench('PERF-006', 'Auth /api/homepage (c=5)', {
      path: '/api/homepage',
      connections: 5,
      duration: 2,
      headers: { Authorization: `Bearer ${readerToken}` },
      maxP95: 1000,
    });
    expect(s.thresholdPassed).to.equal(true);
    this.actual = `${s.rpsAvg} req/s | avg ${s.latencyAvgMs}ms | p95 ${s.p95Ms}ms`;
  });

  it('[PERF-007] Top Picks ranking query (c=5)', async function () {
    const s = await runBench('PERF-007', 'GET /api/top-picks (c=5)', { path: '/api/top-picks?limit=10', connections: 5, duration: 2, maxP95: 800 });
    expect(s.thresholdPassed).to.equal(true);
    this.actual = `${s.rpsAvg} req/s | avg ${s.latencyAvgMs}ms | p95 ${s.p95Ms}ms`;
  });

  it('[PERF-008] Recommendations endpoint query (c=5)', async function () {
    const s = await runBench('PERF-008', 'GET /api/recommendations (c=5)', {
      path: '/api/recommendations',
      connections: 5,
      duration: 2,
      headers: { Authorization: `Bearer ${readerToken}` },
      maxP95: 800,
    });
    expect(s.thresholdPassed).to.equal(true);
    this.actual = `${s.rpsAvg} req/s | avg ${s.latencyAvgMs}ms | p95 ${s.p95Ms}ms`;
  });

  it('[PERF-009] Stories pagination page 1 (per_page=10)', async function () {
    const s = await runBench('PERF-009', 'Stories Page 1 (c=5)', { path: '/api/stories?page=1&per_page=10', connections: 5, duration: 2, maxP95: 800 });
    expect(s.thresholdPassed).to.equal(true);
    this.actual = `${s.rpsAvg} req/s | avg ${s.latencyAvgMs}ms | p95 ${s.p95Ms}ms`;
  });

  it('[PERF-010] Large serialization stories list (per_page=100)', async function () {
    const s = await runBench('PERF-010', 'Stories Large Page (per_page=100)', { path: '/api/stories?page=1&per_page=100', connections: 3, duration: 2, maxP95: 1000 });
    expect(s.thresholdPassed).to.equal(true);
    this.actual = `${s.rpsAvg} req/s | avg ${s.latencyAvgMs}ms | p95 ${s.p95Ms}ms`;
  });

  it('[PERF-011] Search endpoint keyword query (c=5)', async function () {
    const s = await runBench('PERF-011', 'Search Keyword (c=5)', { path: '/api/stories/search?q=Shadow', connections: 5, duration: 2, maxP95: 800 });
    expect(s.thresholdPassed).to.equal(true);
    this.actual = `${s.rpsAvg} req/s | avg ${s.latencyAvgMs}ms | p95 ${s.p95Ms}ms`;
  });

  it('[PERF-012] Search endpoint genre filter query (c=5)', async function () {
    const s = await runBench('PERF-012', 'Search Genre Filter (c=5)', { path: '/api/stories/search?genre=Thriller&sort=popular', connections: 5, duration: 2, maxP95: 800 });
    expect(s.thresholdPassed).to.equal(true);
    this.actual = `${s.rpsAvg} req/s | avg ${s.latencyAvgMs}ms | p95 ${s.p95Ms}ms`;
  });

  it('[PERF-013] Story details + chapters fetch (c=5)', async function () {
    const s = await runBench('PERF-013', 'Story Detail #1 (c=5)', { path: '/api/stories/1', connections: 5, duration: 2, maxP95: 800 });
    expect(s.thresholdPassed).to.equal(true);
    this.actual = `${s.rpsAvg} req/s | avg ${s.latencyAvgMs}ms | p95 ${s.p95Ms}ms`;
  });

  it('[PERF-014] Static index.html delivery (c=10)', async function () {
    const s = await runBench('PERF-014', 'Static index.html (c=10)', { path: '/', connections: 10, duration: 2, maxP95: 500 });
    expect(s.thresholdPassed).to.equal(true);
    this.actual = `${s.rpsAvg} req/s | avg ${s.latencyAvgMs}ms | p95 ${s.p95Ms}ms`;
  });

  it('[PERF-015] Static cover image asset delivery (c=5)', async function () {
    const s = await runBench('PERF-015', 'Static Cover Image (c=5)', { path: '/uploads/covers/default_cover3.png', connections: 5, duration: 2, maxP95: 800 });
    expect(s.thresholdPassed).to.equal(true);
    this.actual = `${s.rpsAvg} req/s | avg ${s.latencyAvgMs}ms | p95 ${s.p95Ms}ms`;
  });

  it('[PERF-016] Recovery check & memory footprint under safe ceiling', async function () {
    const s = await runBench('PERF-016', 'Post-load Recovery (c=1)', { path: '/api/health', connections: 1, duration: 2, maxP95: 300 });
    const memMb = Math.round(process.memoryUsage().rss / (1024 * 1024));
    expect(s.thresholdPassed).to.equal(true);
    expect(memMb).to.be.below(1024);
    this.actual = `Recovery avg ${s.latencyAvgMs}ms | Runner RSS ${memMb}MB`;
  });
});
