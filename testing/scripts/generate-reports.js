'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../config/env');
const { generateExcelReport } = require('./generate-excel-report');
const { generateHtmlReport } = require('./generate-html-report');

async function generateMarkdownReports() {
  const master = JSON.parse(fs.readFileSync(path.join(config.dirs.json, 'master-results.json'), 'utf-8'));
  const secPath = path.join(config.dirs.security, 'security-findings.json');
  const secFindings = fs.existsSync(secPath) ? JSON.parse(fs.readFileSync(secPath, 'utf-8')) : [];
  const failed = (master.results || []).filter((r) => r.status === 'FAILED');

  fs.mkdirSync(config.dirs.docs, { recursive: true });

  const defectMd = [
    '# DEFECT_REPORT.md — Inkverse Full-Stack QA',
    '',
    `Generated: ${new Date().toISOString()}`,
    `Total Open Defects (from failed tests): **${failed.length}**`,
    '',
    '| Defect ID | Test ID | Title | Platform | Severity | Source | Actual |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...failed.map(
      (f) => `| DEF-${f.id} | ${f.id} | ${f.scenario.replace(/\|/g, '/')} | ${f.platform} | ${f.severity} | ${f.sourceFile} | ${String(f.actual).replace(/[\r\n|]+/g, ' ').slice(0, 140)} |`
    ),
    '',
    'Note: Security audit failures represent real confirmed defensive findings in the Web server, legacy PHP backend, or Android app manifest/codebase. Application business logic was intentionally preserved without hiding defects.',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(config.dirs.docs, 'DEFECT_REPORT.md'), defectMd, 'utf-8');

  const secMd = [
    '# SECURITY_ASSESSMENT.md — Defensive Security Review',
    '',
    `Generated: ${new Date().toISOString()}`,
    `Confirmed Findings: **${secFindings.length}**`,
    '',
    '## Scope',
    '- Web Node.js Application (`inkverse-web/server.js`, `db.js`, `public/app.js`)',
    '- Legacy PHP Backend (`C:/xampp/htdocs/inkverse/inkverse/*.php`)',
    '- Android Application (`C:/Users/charu/AndroidStudioProjects/inkverse`)',
    '',
    '## Confirmed Findings',
    '',
    '| ID | Component | Source File | Severity | Status | Description | Evidence | Remediation |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
    ...secFindings.map(
      (f) => `| ${f.findingId} | ${f.component} | ${f.sourceFile} | ${f.severity} | ${f.status} | ${f.description} | \`${String(f.evidence).replace(/`/g, '')}\` | ${f.remediation} |`
    ),
    '',
  ].join('\n');
  fs.writeFileSync(path.join(config.dirs.docs, 'SECURITY_ASSESSMENT.md'), secMd, 'utf-8');
}

async function generateAllReports() {
  await generateExcelReport();
  generateHtmlReport();
  await generateMarkdownReports();
}

if (require.main === module) {
  generateAllReports().catch((err) => { console.error(err); process.exit(1); });
}

module.exports = { generateAllReports };
