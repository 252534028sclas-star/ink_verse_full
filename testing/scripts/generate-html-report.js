'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../config/env');

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function generateJunitXml(master) {
  const results = master.results || [];
  const total = results.length;
  const failures = results.filter((r) => r.status === 'FAILED').length;
  const skipped = results.filter((r) => r.status === 'SKIPPED' || r.status === 'BLOCKED').length;

  const cases = results
    .map((r) => {
      const attrs = `classname="${esc(r.category)}" name="[${esc(r.id)}] ${esc(r.scenario)}" time="${((r.durationMs || 0) / 1000).toFixed(3)}"`;
      if (r.status === 'FAILED') {
        return `    <testcase ${attrs}><failure message="${esc(r.actual)}">${esc(r.actual)}</failure></testcase>`;
      }
      if (r.status === 'BLOCKED' || r.status === 'SKIPPED') {
        return `    <testcase ${attrs}><skipped message="${esc(r.actual)}"/></testcase>`;
      }
      return `    <testcase ${attrs}/>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<testsuites name="Inkverse Full-Stack QA" tests="${total}" failures="${failures}" skipped="${skipped}">\n  <testsuite name="Inkverse" tests="${total}" failures="${failures}" skipped="${skipped}">\n${cases}\n  </testsuite>\n</testsuites>\n`;
  fs.mkdirSync(config.dirs.junit, { recursive: true });
  const out = path.join(config.dirs.junit, 'test-results.xml');
  fs.writeFileSync(out, xml, 'utf-8');
  return out;
}

function generateHtmlReport() {
  const masterPath = path.join(config.dirs.json, 'master-results.json');
  const master = JSON.parse(fs.readFileSync(masterPath, 'utf-8'));
  const results = master.results || [];
  const junitPath = generateJunitXml(master);

  const passed = results.filter((r) => r.status === 'PASSED').length;
  const failed = results.filter((r) => r.status === 'FAILED').length;
  const blocked = results.filter((r) => r.status === 'BLOCKED').length;
  const skipped = results.filter((r) => r.status === 'SKIPPED').length;
  const executed = passed + failed;
  const passRate = executed ? ((passed / executed) * 100).toFixed(2) : '0.00';

  const secPath = path.join(config.dirs.security, 'security-findings.json');
  const secFindings = fs.existsSync(secPath) ? JSON.parse(fs.readFileSync(secPath, 'utf-8')) : [];
  const perfPath = path.join(config.dirs.performance, 'performance-summary.json');
  const perfData = fs.existsSync(perfPath) ? JSON.parse(fs.readFileSync(perfPath, 'utf-8')) : [];

  const catSummary = Object.entries(master.suiteSummary || {});

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Inkverse QA Master Test Report</title>
<style>
  body{margin:0;background:#0b0a0c;color:#f4efe9;font-family:Inter,Segoe UI,system-ui,sans-serif;padding:28px;line-height:1.45}
  h1,h2{font-family:Georgia,serif;margin:0 0 10px}
  h1 span{color:#c92a3e;font-style:italic}
  .sub{color:#a69ea8;font-size:0.9rem;margin-bottom:24px}
  .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:14px;margin-bottom:26px}
  .kpi{background:#16141a;border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:16px}
  .kpi .v{font-size:1.75rem;font-weight:700}
  .kpi .l{font-size:0.78rem;color:#a69ea8;text-transform:uppercase;letter-spacing:.05em}
  .card{background:#16141a;border:1px solid rgba(255,255,255,0.08);border-radius:16px;padding:20px;margin-bottom:22px;overflow-x:auto}
  table{width:100%;border-collapse:collapse;font-size:0.84rem}
  th,td{padding:9px 10px;border-bottom:1px solid rgba(255,255,255,0.07);text-align:left;vertical-align:top}
  th{color:#d4a96a;font-size:0.75rem;text-transform:uppercase;letter-spacing:.05em}
  .pill{display:inline-block;padding:3px 9px;border-radius:99px;font-size:0.72rem;font-weight:700}
  .PASSED{background:rgba(63,182,139,.18);color:#6de2b7}
  .FAILED{background:rgba(226,85,99,.2);color:#ff808c}
  .BLOCKED{background:rgba(212,169,106,.2);color:#f0c987}
  .SKIPPED{background:rgba(255,159,67,.2);color:#ffbe76}
  .filters{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
  button,input{background:#1e1b24;color:#f4efe9;border:1px solid rgba(255,255,255,0.14);border-radius:99px;padding:7px 14px;font-size:0.82rem}
  button{cursor:pointer}
  button.active{background:#c92a3e;border-color:#c92a3e}
  .bar-wrap{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:0.82rem}
  .bar-bg{flex:1;height:12px;background:#24202b;border-radius:99px;overflow:hidden;display:flex}
  .b-pass{background:#3fb68b}.b-fail{background:#e25563}.b-blk{background:#d4a96a}
</style>
</head>
<body>
  <h1>Ink<span>verse</span> — Master QA Test Report</h1>
  <div class="sub">Generated ${esc(master.finishedAt)} &middot; Isolated test DB &middot; Browser: ${esc(master.environment.browser)} (headless=${master.environment.headless})</div>

  <div class="kpis">
    <div class="kpi"><div class="v">${results.length}</div><div class="l">Total Cases</div></div>
    <div class="kpi"><div class="v">${executed}</div><div class="l">Executed</div></div>
    <div class="kpi"><div class="v" style="color:#6de2b7">${passed}</div><div class="l">Passed</div></div>
    <div class="kpi"><div class="v" style="color:#ff808c">${failed}</div><div class="l">Failed</div></div>
    <div class="kpi"><div class="v" style="color:#f0c987">${blocked}</div><div class="l">Blocked</div></div>
    <div class="kpi"><div class="v">${passRate}%</div><div class="l">Pass Rate (Exec)</div></div>
    <div class="kpi"><div class="v" style="color:#ff808c">${secFindings.length}</div><div class="l">Security Findings</div></div>
  </div>

  <div class="card">
    <h2>Suite Breakdown</h2>
    ${catSummary.map(([name, s]) => {
      const tot = Math.max(1, s.total);
      return `<div class="bar-wrap"><span style="width:125px;font-weight:600">${esc(name.toUpperCase())}</span><div class="bar-bg"><div class="b-pass" style="width:${(s.passed / tot) * 100}%"></div><div class="b-fail" style="width:${(s.failed / tot) * 100}%"></div><div class="b-blk" style="width:${(s.blocked / tot) * 100}%"></div></div><span style="width:165px;text-align:right;color:#a69ea8">${s.passed}P / ${s.failed}F / ${s.blocked}B</span></div>`;
    }).join('')}
  </div>

  ${perfData.length ? `
  <div class="card">
    <h2>Performance Benchmarks (Local Autocannon)</h2>
    <table>
      <thead><tr><th>ID</th><th>Scenario</th><th>RPS</th><th>Avg ms</th><th>P95 ms</th><th>P99 ms</th><th>Error %</th><th>Threshold</th></tr></thead>
      <tbody>${perfData.map((p) => `<tr><td>${esc(p.id)}</td><td>${esc(p.label)}</td><td>${p.rpsAvg}</td><td>${p.latencyAvgMs}</td><td>${p.p95Ms}</td><td>${p.p99Ms}</td><td>${p.errorRate}%</td><td><span class="pill ${p.thresholdPassed ? 'PASSED' : 'FAILED'}">${p.thresholdPassed ? 'PASS' : 'FAIL'}</span></td></tr>`).join('')}</tbody>
    </table>
  </div>` : ''}

  ${secFindings.length ? `
  <div class="card">
    <h2>Confirmed Security Assessment Findings</h2>
    <table>
      <thead><tr><th>ID</th><th>Component</th><th>File</th><th>Severity</th><th>Description</th><th>Remediation</th></tr></thead>
      <tbody>${secFindings.map((f) => `<tr><td>${esc(f.findingId)}</td><td>${esc(f.component)}</td><td>${esc(f.sourceFile)}</td><td><span class="pill FAILED">${esc(f.severity)}</span></td><td>${esc(f.description)}</td><td>${esc(f.remediation)}</td></tr>`).join('')}</tbody>
    </table>
  </div>` : ''}

  <div class="card">
    <h2>All Test Cases (${results.length})</h2>
    <div class="filters">
      <input id="q" placeholder="Filter by ID, scenario, module…" oninput="filterTbl()" />
      <button class="active" onclick="setSt('ALL',this)">All</button>
      <button onclick="setSt('PASSED',this)">Passed (${passed})</button>
      <button onclick="setSt('FAILED',this)">Failed (${failed})</button>
      <button onclick="setSt('BLOCKED',this)">Blocked (${blocked})</button>
    </div>
    <table id="tbl">
      <thead><tr><th>ID</th><th>Cat</th><th>Module</th><th>Scenario</th><th>Status</th><th>ms</th><th>Actual</th></tr></thead>
      <tbody>
        ${results.map((r) => `<tr data-st="${esc(r.status)}"><td><strong>${esc(r.id)}</strong></td><td>${esc(r.category)}</td><td>${esc(r.module)}</td><td>${esc(r.scenario)}</td><td><span class="pill ${esc(r.status)}">${esc(r.status)}</span></td><td>${r.durationMs}</td><td>${esc(r.actual)}</td></tr>`).join('')}
      </tbody>
    </table>
  </div>
<script>
let curSt = 'ALL';
function setSt(s, btn){curSt=s;document.querySelectorAll('.filters button').forEach(b=>b.classList.remove('active'));btn.classList.add('active');filterTbl();}
function filterTbl(){const q=document.getElementById('q').value.toLowerCase();document.querySelectorAll('#tbl tbody tr').forEach(tr=>{const okSt=curSt==='ALL'||tr.dataset.st===curSt;const okQ=!q||tr.textContent.toLowerCase().includes(q);tr.style.display=okSt&&okQ?'':'none';});}
</script>
</body>
</html>`;

  fs.mkdirSync(config.dirs.html, { recursive: true });
  const out = path.join(config.dirs.html, 'index.html');
  fs.writeFileSync(out, html, 'utf-8');
  console.log(`HTML report generated: ${out}`);
  console.log(`JUnit XML generated: ${junitPath}`);
  return { htmlPath: out, junitPath };
}

if (require.main === module) {
  generateHtmlReport();
}

module.exports = { generateHtmlReport, generateJunitXml };
