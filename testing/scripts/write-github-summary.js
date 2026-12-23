'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../config/env');

function sumSuites(summary, keys) {
  const out = { total: 0, passed: 0, failed: 0, blocked: 0, skipped: 0 };
  for (const k of keys) {
    const s = summary[k];
    if (!s) continue;
    out.total += Number(s.total || 0);
    out.passed += Number(s.passed || 0);
    out.failed += Number(s.failed || 0);
    out.blocked += Number(s.blocked || 0);
    out.skipped += Number(s.skipped || 0);
  }
  return out;
}

function writeGithubSummary() {
  const masterPath = path.join(config.dirs.json, 'master-results.json');
  if (!fs.existsSync(masterPath)) {
    console.warn(`No master-results.json at ${masterPath}`);
    return;
  }

  const master = JSON.parse(fs.readFileSync(masterPath, 'utf-8'));
  const results = master.results || [];
  const summary = master.suiteSummary || {};

  const passed = results.filter((r) => r.status === 'PASSED').length;
  const failed = results.filter((r) => r.status === 'FAILED').length;
  const blocked = results.filter((r) => r.status === 'BLOCKED').length;
  const skipped = results.filter((r) => r.status === 'SKIPPED').length;
  const executed = passed + failed;
  const passRate = executed ? `${((passed / executed) * 100).toFixed(2)}%` : '0%';

  const rows = [
    ['Appium', sumSuites(summary, ['android'])],
    ['Selenium', sumSuites(summary, ['web', 'accessibility'])],
    ['Load', sumSuites(summary, ['performance'])],
    ['Security', sumSuites(summary, ['security'])],
    ['Regression', sumSuites(summary, ['api', 'database', 'integration', 'validation', 'authentication', 'reliability', 'ai'])],
  ];

  const lines = [
    `## InkVerse — Master Test Report`,
    ``,
    `| Metric | Value |`,
    `| --- | --- |`,
    `| Total Unique Designed | ${results.length} |`,
    `| Executed | ${executed} |`,
    `| Passed | ${passed} |`,
    `| Failed | ${failed} |`,
    `| Blocked | ${blocked} |`,
    `| Skipped | ${skipped} |`,
    `| Pass Rate | ${passRate} |`,
    ``,
    `### Suite Breakdown`,
    ``,
    `| Suite | Total | Passed | Failed | Blocked |`,
    `| --- | ---: | ---: | ---: | ---: |`,
    ...rows.map(([label, s]) => `| ${label} | ${s.total} | ${s.passed} | ${s.failed} | ${s.blocked} |`),
    ``,
    `> Download **MASTER_SOFTWARE_TEST_REPORT.xlsx** from the **Artifacts** section below.`,
  ];

  const nonPassed = results.filter((r) => r.status !== 'PASSED');
  if (nonPassed.length > 0) {
    lines.push('', '<details>', `<summary>Non-Passed Test Cases (${nonPassed.length})</summary>`, '', '| Test ID | Status | Details |', '| --- | --- | --- |');
    for (const r of nonPassed.slice(0, 50)) {
      const detail = String(r.actual || r.remarks || '').replace(/[\r\n|]+/g, ' ').slice(0, 140);
      lines.push(`| ${r.id} | ${r.status} | ${detail} |`);
    }
    lines.push('</details>');
  }

  const md = lines.join('\n') + '\n';
  console.log(md);

  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (summaryFile) {
    fs.appendFileSync(summaryFile, md, 'utf-8');
  }
}

if (require.main === module) {
  writeGithubSummary();
}

module.exports = { writeGithubSummary };
