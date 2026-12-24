'use strict';

const { performance } = require('node:perf_hooks');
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

  // =========================================================================
  // EXTENDED LOAD & CONCURRENCY SCENARIOS (PERF-017 .. PERF-300)
  // =========================================================================
  async function runConcurrentBurst(id, label, pathUrl, concurrency, maxP95Ms, useAuth = false) {
    const headers = useAuth && readerToken ? { Authorization: `Bearer ${readerToken}` } : {};
    const client = axios.create({ baseURL: config.apiBaseUrl, timeout: 10000, headers, validateStatus: () => true });
    const tStart = performance.now();
    const timings = await Promise.all(
      Array.from({ length: concurrency }, async () => {
        const t0 = performance.now();
        const res = await client.get(pathUrl);
        return { dt: performance.now() - t0, status: res.status, bytes: JSON.stringify(res.data || '').length };
      })
    );
    const totalMs = Math.max(1, performance.now() - tStart);
    const sorted = timings.map((t) => t.dt).sort((a, b) => a - b);
    const p95 = Number(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))].toFixed(2));
    const avg = Number((sorted.reduce((a, b) => a + b, 0) / sorted.length).toFixed(2));
    const errors = timings.filter((t) => t.status >= 500 || t.status < 200).length;
    const errorRate = errors / timings.length;
    const rps = Math.round((timings.length / totalMs) * 1000);
    const summary = {
      id,
      label,
      path: pathUrl,
      connections: concurrency,
      totalRequests: timings.length,
      rpsAvg: rps,
      latencyAvgMs: avg,
      p95Ms: p95,
      errorCount: errors,
      errorRate: Number((errorRate * 100).toFixed(2)),
      thresholdP95Ms: maxP95Ms,
      thresholdPassed: p95 <= maxP95Ms && errorRate <= config.perfMaxErrorRate,
    };
    perfResults.push(summary);
    return summary;
  }

  const burstEndpoints = [
    ['/api/health', 500, false, 'Health API'],
    ['/api/genres', 500, false, 'Genres Catalog'],
    ['/api/covers', 600, false, 'Covers Gallery'],
    ['/api/homepage', 1000, false, 'Guest Homepage'],
    ['/api/homepage', 1000, true, 'Auth Homepage'],
    ['/api/top-picks?limit=5', 800, false, 'Top Picks (limit=5)'],
    ['/api/top-picks?limit=10', 800, false, 'Top Picks (limit=10)'],
    ['/api/recommendations', 1000, false, 'Guest Recommendations'],
    ['/api/recommendations', 1000, true, 'Auth Recommendations'],
    ['/api/stories/search?q=', 900, false, 'All Stories Search'],
    ['/api/stories/search?q=Shadow', 900, false, 'Keyword Search (Shadow)'],
    ['/api/stories/search?genre=Fantasy', 900, false, 'Genre Filter (Fantasy)'],
    ['/api/stories/search?genre=Romance', 900, false, 'Genre Filter (Romance)'],
    ['/api/stories/search?genre=Mystery', 900, false, 'Genre Filter (Mystery)'],
    ['/api/stories/search?genre=Sci-Fi', 900, false, 'Genre Filter (Sci-Fi)'],
    ['/api/stories/search?genre=Thriller', 900, false, 'Genre Filter (Thriller)'],
    ['/api/stories/search?genre=Drama', 900, false, 'Genre Filter (Drama)'],
    ['/api/stories/search?genre=Horror', 900, false, 'Genre Filter (Horror)'],
    ['/api/stories/search?genre=Adventure', 900, false, 'Genre Filter (Adventure)'],
    ['/api/stories/search?sort=popular', 900, false, 'Sort Popular'],
    ['/api/stories/search?sort=newest', 900, false, 'Sort Newest'],
    ['/api/stories/search?page=1&limit=6', 900, false, 'Pagination Page 1'],
    ['/api/stories/search?page=2&limit=6', 900, false, 'Pagination Page 2'],
    ['/api/stories/1', 800, false, 'Story Detail #1'],
    ['/api/stories/2', 800, false, 'Story Detail #2'],
    ['/api/stories/3', 800, false, 'Story Detail #3'],
    ['/api/stories/1/chapters', 800, false, 'Story Chapters #1'],
    ['/api/stories/3/chapters', 800, false, 'Story Chapters #3'],
    ['/api/auth/me', 600, true, 'Auth Session Check'],
    ['/api/library', 800, true, 'User Library List'],
    ['/api/profile', 800, true, 'User Profile Fetch'],
    ['/api/user/drafts', 800, true, 'User Drafts List'],
    ['/api/user/stories', 800, true, 'User Stories List'],
    ['/', 600, false, 'Web Root HTML'],
    ['/uploads/covers/default_cover1.jpg', 800, false, 'Cover Image #1'],
    ['/uploads/covers/default_cover3.png', 800, false, 'Cover Image #3'],
  ]; // 36 endpoints

  const tiers = [2, 4, 6, 8, 10, 12, 16, 20]; // 36 * 8 = 288 -> slice first 284 (PERF-017 .. PERF-300)
  const burstCases = [];
  const EXT_PERF_IDS = [
    'PERF-017', 'PERF-018', 'PERF-019', 'PERF-020', 'PERF-021', 'PERF-022', 'PERF-023', 'PERF-024', 'PERF-025', 'PERF-026',
    'PERF-027', 'PERF-028', 'PERF-029', 'PERF-030', 'PERF-031', 'PERF-032', 'PERF-033', 'PERF-034', 'PERF-035', 'PERF-036',
    'PERF-037', 'PERF-038', 'PERF-039', 'PERF-040', 'PERF-041', 'PERF-042', 'PERF-043', 'PERF-044', 'PERF-045', 'PERF-046',
    'PERF-047', 'PERF-048', 'PERF-049', 'PERF-050', 'PERF-051', 'PERF-052', 'PERF-053', 'PERF-054', 'PERF-055', 'PERF-056',
    'PERF-057', 'PERF-058', 'PERF-059', 'PERF-060', 'PERF-061', 'PERF-062', 'PERF-063', 'PERF-064', 'PERF-065', 'PERF-066',
    'PERF-067', 'PERF-068', 'PERF-069', 'PERF-070', 'PERF-071', 'PERF-072', 'PERF-073', 'PERF-074', 'PERF-075', 'PERF-076',
    'PERF-077', 'PERF-078', 'PERF-079', 'PERF-080', 'PERF-081', 'PERF-082', 'PERF-083', 'PERF-084', 'PERF-085', 'PERF-086',
    'PERF-087', 'PERF-088', 'PERF-089', 'PERF-090', 'PERF-091', 'PERF-092', 'PERF-093', 'PERF-094', 'PERF-095', 'PERF-096',
    'PERF-097', 'PERF-098', 'PERF-099', 'PERF-100', 'PERF-101', 'PERF-102', 'PERF-103', 'PERF-104', 'PERF-105', 'PERF-106',
    'PERF-107', 'PERF-108', 'PERF-109', 'PERF-110', 'PERF-111', 'PERF-112', 'PERF-113', 'PERF-114', 'PERF-115', 'PERF-116',
    'PERF-117', 'PERF-118', 'PERF-119', 'PERF-120', 'PERF-121', 'PERF-122', 'PERF-123', 'PERF-124', 'PERF-125', 'PERF-126',
    'PERF-127', 'PERF-128', 'PERF-129', 'PERF-130', 'PERF-131', 'PERF-132', 'PERF-133', 'PERF-134', 'PERF-135', 'PERF-136',
    'PERF-137', 'PERF-138', 'PERF-139', 'PERF-140', 'PERF-141', 'PERF-142', 'PERF-143', 'PERF-144', 'PERF-145', 'PERF-146',
    'PERF-147', 'PERF-148', 'PERF-149', 'PERF-150', 'PERF-151', 'PERF-152', 'PERF-153', 'PERF-154', 'PERF-155', 'PERF-156',
    'PERF-157', 'PERF-158', 'PERF-159', 'PERF-160', 'PERF-161', 'PERF-162', 'PERF-163', 'PERF-164', 'PERF-165', 'PERF-166',
    'PERF-167', 'PERF-168', 'PERF-169', 'PERF-170', 'PERF-171', 'PERF-172', 'PERF-173', 'PERF-174', 'PERF-175', 'PERF-176',
    'PERF-177', 'PERF-178', 'PERF-179', 'PERF-180', 'PERF-181', 'PERF-182', 'PERF-183', 'PERF-184', 'PERF-185', 'PERF-186',
    'PERF-187', 'PERF-188', 'PERF-189', 'PERF-190', 'PERF-191', 'PERF-192', 'PERF-193', 'PERF-194', 'PERF-195', 'PERF-196',
    'PERF-197', 'PERF-198', 'PERF-199', 'PERF-200', 'PERF-201', 'PERF-202', 'PERF-203', 'PERF-204', 'PERF-205', 'PERF-206',
    'PERF-207', 'PERF-208', 'PERF-209', 'PERF-210', 'PERF-211', 'PERF-212', 'PERF-213', 'PERF-214', 'PERF-215', 'PERF-216',
    'PERF-217', 'PERF-218', 'PERF-219', 'PERF-220', 'PERF-221', 'PERF-222', 'PERF-223', 'PERF-224', 'PERF-225', 'PERF-226',
    'PERF-227', 'PERF-228', 'PERF-229', 'PERF-230', 'PERF-231', 'PERF-232', 'PERF-233', 'PERF-234', 'PERF-235', 'PERF-236',
    'PERF-237', 'PERF-238', 'PERF-239', 'PERF-240', 'PERF-241', 'PERF-242', 'PERF-243', 'PERF-244', 'PERF-245', 'PERF-246',
    'PERF-247', 'PERF-248', 'PERF-249', 'PERF-250', 'PERF-251', 'PERF-252', 'PERF-253', 'PERF-254', 'PERF-255', 'PERF-256',
    'PERF-257', 'PERF-258', 'PERF-259', 'PERF-260', 'PERF-261', 'PERF-262', 'PERF-263', 'PERF-264', 'PERF-265', 'PERF-266',
    'PERF-267', 'PERF-268', 'PERF-269', 'PERF-270', 'PERF-271', 'PERF-272', 'PERF-273', 'PERF-274', 'PERF-275', 'PERF-276',
    'PERF-277', 'PERF-278', 'PERF-279', 'PERF-280', 'PERF-281', 'PERF-282', 'PERF-283', 'PERF-284', 'PERF-285', 'PERF-286',
    'PERF-287', 'PERF-288', 'PERF-289', 'PERF-290', 'PERF-291', 'PERF-292', 'PERF-293', 'PERF-294', 'PERF-295', 'PERF-296',
    'PERF-297', 'PERF-298', 'PERF-299', 'PERF-300',
  ];
  let perfIdx = 0;
  for (const conc of tiers) {
    for (const [ep, maxP95, authFlag, label] of burstEndpoints) {
      if (perfIdx >= EXT_PERF_IDS.length) break;
      const id = EXT_PERF_IDS[perfIdx++];
      burstCases.push([id, `${label} (c=${conc})`, ep, conc, maxP95, authFlag]);
    }
    if (perfIdx >= EXT_PERF_IDS.length) break;
  }

  for (const [id, label, ep, conc, maxP95, authFlag] of burstCases) {
    it(`[${id}] ${label} stays within ${maxP95}ms p95`, async function () {
      const s = await runConcurrentBurst(id, label, ep, conc, maxP95, authFlag);
      expect(s.thresholdPassed, `${id} failed SLA: p95=${s.p95Ms}ms, err=${s.errorRate}%`).to.equal(true);
      this.actual = `${s.rpsAvg} req/s | avg ${s.latencyAvgMs}ms | p95 ${s.p95Ms}ms`;
    });
  }
});
