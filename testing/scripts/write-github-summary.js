'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../config/env');

function writeGithubSummary() {
  const masterPath = path.join(config.dirs.json, 'master-results.json');
  if (!fs.existsSync(masterPath)) {
    console.warn(`No master-results.json at ${masterPath}`);
    return;
  }

  const master = JSON.parse(fs.readFileSync(masterPath, 'utf-8'));
  const results = master.results || [];
  const passed = results.filter((r) => r.status === 'PASSED').length;
  const failed = results.filter((r) => r.status === 'FAILED').length;
  const blocked = results.filter((r) => r.status === 'BLOCKED').length;
  const skipped = results.filter((r) => r.status === 'SKIPPED').length;
  const executed = passed + failed;
  const passRate = executed ? ((passed / executed) * 100).toFixed(2) : '0.00';

  const lines = [
    `## InkVerse Automated QA Results`,
    ``,
    `- **Total Recorded:** ${results.length} | **Executed:** ${executed} | **Passed:** ${passed} | **Failed:** ${failed} | **Blocked:** ${blocked} | **Skipped:** ${skipped}`,
    `- **Pass Rate (Executed):** **${passRate}%**`,
    `- **Excel Report:** \`testing/reports/excel/MASTER_SOFTWARE_TEST_REPORT.xlsx\` (downloadable in job Artifacts)`,
    ``,
    `| Suite | Total | Passed | Failed | Blocked | Skipped |`,
    `| --- | ---: | ---: | ---: | ---: | ---: |`,
  ];

  const summary = master.suiteSummary || {};
  for (const [name, s] of Object.entries(summary)) {
    lines.push(`| ${name} | ${s.total} | ${s.passed} | ${s.failed} | ${s.blocked} | ${s.skipped} |`);
  }

  const nonPassed = results.filter((r) => r.status !== 'PASSED');
  if (nonPassed.length > 0) {
    lines.push('', '### Non-Passed Test Cases', '', '| Test ID | Status | Details |', '| --- | --- | --- |');
    for (const r of nonPassed.slice(0, 50)) {
      const detail = String(r.actual || r.remarks || '').replace(/[\r\n|]+/g, ' ').slice(0, 140);
      lines.push(`| ${r.id} | ${r.status} | ${detail} |`);
    }
  }

  lines.push(
    '',
    `<details>`,
    `<summary>All Test Cases (${results.length} total — click to expand)</summary>`,
    '',
    '| Test ID | Category | Status | Duration (ms) | Scenario |',
    '| --- | --- | --- | ---: | --- |'
  );
  for (const r of results) {
    const icon = r.status === 'PASSED' ? '✅' : r.status === 'FAILED' ? '❌' : r.status === 'SKIPPED' ? '⏭️' : '⚠️';
    const scenario = String(r.scenario || '').replace(/[\r\n|]+/g, ' ').slice(0, 100);
    lines.push(`| ${r.id} | ${r.category || ''} | ${icon} ${r.status} | ${r.durationMs ?? 0} | ${scenario} |`);
  }
  lines.push('</details>');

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
