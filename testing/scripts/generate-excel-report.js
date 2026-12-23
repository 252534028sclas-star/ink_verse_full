'use strict';

const fs = require('node:fs');
const path = require('node:path');
const ExcelJS = require('exceljs');
const { config } = require('../config/env');

const STATUS_STYLES = {
  PASSED: { fill: 'FFD4EDDA', font: 'FF155724' },
  FAILED: { fill: 'FFF8D7DA', font: 'FF721C24' },
  BLOCKED: { fill: 'FFFFF3CD', font: 'FF856404' },
  SKIPPED: { fill: 'FFFFE5D0', font: 'FF984C0C' },
  'NOT EXECUTED': { fill: 'FFD1ECF1', font: 'FF0C5460' },
};

const HEADER_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B1419' } };
const HEADER_FONT = { bold: true, color: { argb: 'FFF4EFE9' }, size: 11 };

const TEST_COLUMNS = [
  { header: 'S.No', key: 'sno', width: 6 },
  { header: 'Test Case ID', key: 'id', width: 13 },
  { header: 'Module', key: 'module', width: 26 },
  { header: 'Platform', key: 'platform', width: 26 },
  { header: 'Category', key: 'category', width: 12 },
  { header: 'Test Scenario', key: 'scenario', width: 42 },
  { header: 'Preconditions', key: 'preconditions', width: 26 },
  { header: 'Test Data', key: 'testData', width: 20 },
  { header: 'Execution Steps', key: 'steps', width: 26 },
  { header: 'Expected Result', key: 'expected', width: 30 },
  { header: 'Actual Result', key: 'actual', width: 34 },
  { header: 'Status', key: 'status', width: 14 },
  { header: 'Priority', key: 'priority', width: 9 },
  { header: 'Severity', key: 'severity', width: 10 },
  { header: 'Duration (ms)', key: 'durationMs', width: 13 },
  { header: 'Timestamp', key: 'timestamp', width: 22 },
  { header: 'Evidence Path', key: 'evidence', width: 32 },
  { header: 'Defect Ref', key: 'defectRef', width: 12 },
  { header: 'Remarks', key: 'remarks', width: 28 },
];

function styleHeaderRow(ws) {
  const row = ws.getRow(1);
  row.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = { bottom: { style: 'medium', color: { argb: 'FFC92A3E' } } };
  });
  row.height = 28;
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columnCount } };
}

function addTestRows(ws, items) {
  ws.columns = TEST_COLUMNS;
  styleHeaderRow(ws);
  items.forEach((t, idx) => {
    const row = ws.addRow({
      sno: idx + 1,
      ...t,
      defectRef: t.status === 'FAILED' ? `DEF-${t.id}` : '',
    });
    row.eachCell((cell) => {
      cell.alignment = { vertical: 'top', wrapText: true };
      cell.border = { bottom: { style: 'thin', color: { argb: 'FFE5E0DC' } } };
    });
    const st = STATUS_STYLES[t.status] || STATUS_STYLES['NOT EXECUTED'];
    const stCell = row.getCell('status');
    stCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: st.fill } };
    stCell.font = { bold: true, color: { argb: st.font } };
    stCell.alignment = { vertical: 'middle', horizontal: 'center' };
  });
}

async function generateExcelReport() {
  const masterPath = path.join(config.dirs.json, 'master-results.json');
  if (!fs.existsSync(masterPath)) {
    throw new Error('master-results.json not found. Run tests first.');
  }
  const master = JSON.parse(fs.readFileSync(masterPath, 'utf-8'));
  const results = master.results || [];

  const perfPath = path.join(config.dirs.performance, 'performance-summary.json');
  const perfData = fs.existsSync(perfPath) ? JSON.parse(fs.readFileSync(perfPath, 'utf-8')) : [];

  const secPath = path.join(config.dirs.security, 'security-findings.json');
  const secFindings = fs.existsSync(secPath) ? JSON.parse(fs.readFileSync(secPath, 'utf-8')) : [];

  const histPath = path.join(config.dirs.json, 'execution-history.json');
  const history = fs.existsSync(histPath) ? JSON.parse(fs.readFileSync(histPath, 'utf-8')) : [];

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Inkverse Automated QA Framework';
  wb.created = new Date();

  // 1. Executive Dashboard
  const dash = wb.addWorksheet('Executive Dashboard', { properties: { tabColor: { argb: 'FFC92A3E' } } });
  dash.columns = [{ width: 32 }, { width: 18 }, { width: 18 }, { width: 18 }, { width: 18 }, { width: 18 }];
  dash.mergeCells('A1:F1');
  const titleCell = dash.getCell('A1');
  titleCell.value = 'INKVERSE — MASTER SOFTWARE TEST EXECUTION DASHBOARD';
  titleCell.fill = HEADER_FILL;
  titleCell.font = { bold: true, size: 15, color: { argb: 'FFF4EFE9' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  dash.getRow(1).height = 36;

  dash.addRow([]);
  const kpiRows = [
    ['Metric', 'Formula / Value'],
    ['Total Designed Test Cases', { formula: "COUNTA('Master Test Cases'!B2:B2000)" }],
    ['Total Executed (Pass + Fail)', { formula: 'B5+B6' }],
    ['Passed Tests', { formula: "COUNTIF('Master Test Cases'!L2:L2000,\"PASSED\")" }],
    ['Failed Tests', { formula: "COUNTIF('Master Test Cases'!L2:L2000,\"FAILED\")" }],
    ['Blocked Tests (Env Missing)', { formula: "COUNTIF('Master Test Cases'!L2:L2000,\"BLOCKED\")" }],
    ['Skipped Tests', { formula: "COUNTIF('Master Test Cases'!L2:L2000,\"SKIPPED\")" }],
    ['Pass % (of Executed)', { formula: 'IFERROR(ROUND((B5/B4)*100,2),0)' }],
    ['Failure % (of Executed)', { formula: 'IFERROR(ROUND((B6/B4)*100,2),0)' }],
    ['Execution Coverage %', { formula: 'IFERROR(ROUND((B4/B3)*100,2),0)' }],
    ['Average Execution Time (ms)', { formula: "IFERROR(ROUND(AVERAGE('Master Test Cases'!O2:O2000),2),0)" }],
    ['Confirmed Security Findings', secFindings.length],
  ];
  kpiRows.forEach((r, idx) => {
    const row = dash.addRow(r);
    if (idx === 0) {
      row.eachCell((c) => { c.fill = HEADER_FILL; c.font = HEADER_FONT; });
    } else {
      row.getCell(1).font = { bold: true };
      row.getCell(2).alignment = { horizontal: 'right' };
    }
  });

  dash.addRow([]);
  const catHeader = dash.addRow(['Category', 'Total', 'Passed', 'Failed', 'Blocked', 'Pass %']);
  catHeader.eachCell((c) => { c.fill = HEADER_FILL; c.font = HEADER_FONT; c.alignment = { horizontal: 'center' }; });
  const cats = ['WEB', 'AND', 'API', 'DB', 'INT', 'VAL', 'AUTH', 'SEC', 'PERF', 'ACC', 'REL', 'AI'];
  for (const cat of cats) {
    const r = dash.addRow([
      cat,
      { formula: `COUNTIF('Master Test Cases'!E2:E2000,"${cat}")` },
      { formula: `COUNTIFS('Master Test Cases'!E2:E2000,"${cat}",'Master Test Cases'!L2:L2000,"PASSED")` },
      { formula: `COUNTIFS('Master Test Cases'!E2:E2000,"${cat}",'Master Test Cases'!L2:L2000,"FAILED")` },
      { formula: `COUNTIFS('Master Test Cases'!E2:E2000,"${cat}",'Master Test Cases'!L2:L2000,"BLOCKED")` },
      { formula: `IFERROR(ROUND((C${dash.rowCount + 1}/(C${dash.rowCount + 1}+D${dash.rowCount + 1}))*100,1),0)` },
    ]);
    r.getCell(1).font = { bold: true };
  }

  // 2. Project Information
  const info = wb.addWorksheet('Project Information');
  info.columns = [{ header: 'Property', key: 'k', width: 30 }, { header: 'Value', key: 'v', width: 65 }];
  styleHeaderRow(info);
  [
    ['Project Name', 'Inkverse (Web + Android + Legacy PHP + DB)'],
    ['Web Application Path', config.webRoot],
    ['Android Application Path', config.androidProjectPath],
    ['Android Package / Activity', `${config.androidPackage} / ${config.androidActivity}`],
    ['PHP Backend Source Path', config.phpBackendPath],
    ['Test Environment URL', config.webBaseUrl],
    ['Isolated Test SQLite DB', config.testSqlitePath],
    ['Web Automation Engine', 'Selenium WebDriver 4 + Chrome Headless'],
    ['Android Automation Engine', 'Appium + UiAutomator2 + WebdriverIO 9'],
    ['Performance Engine', 'Autocannon (Bounded Local Load)'],
    ['Accessibility Engine', 'axe-core (WCAG 2.0/2.1 A/AA) + 6 Viewports'],
    ['Run Started At', master.startedAt],
    ['Run Finished At', master.finishedAt],
  ].forEach(([k, v]) => info.addRow({ k, v }));

  // 3. Master Test Cases
  addTestRows(wb.addWorksheet('Master Test Cases'), results);

  // 4-15. Per-category worksheets
  const sheetMap = [
    ['Web Testing', 'WEB'],
    ['Android Testing', 'AND'],
    ['API Testing', 'API'],
    ['Database Testing', 'DB'],
    ['Integration Testing', 'INT'],
    ['Validation Testing', 'VAL'],
    ['Authentication Testing', 'AUTH'],
    ['Security Assessment', 'SEC'],
    ['Performance Testing', 'PERF'],
    ['Accessibility Testing', 'ACC'],
    ['Reliability Testing', 'REL'],
    ['AI Testing', 'AI'],
  ];
  for (const [name, prefix] of sheetMap) {
    addTestRows(wb.addWorksheet(name), results.filter((r) => r.category === prefix));
  }

  // Replace Performance sheet with richer metrics table appended below
  const perfSheet = wb.getWorksheet('Performance Testing');
  if (perfData.length) {
    perfSheet.addRow([]);
    const ph = perfSheet.addRow(['ID', 'Label', 'Endpoint', 'Conns', 'Total Req', 'Avg RPS', 'Avg ms', 'P50 ms', 'P95 ms', 'P99 ms', 'Error %', 'Threshold Pass']);
    ph.eachCell((c) => { c.fill = HEADER_FILL; c.font = HEADER_FONT; });
    for (const p of perfData) {
      perfSheet.addRow([p.id, p.label, p.path, p.connections, p.totalRequests, p.rpsAvg, p.latencyAvgMs, p.p50Ms, p.p95Ms, p.p99Ms, p.errorRate, p.thresholdPassed ? 'YES' : 'NO']);
    }
  }

  // Append structured findings table on Security Assessment sheet
  const secSheet = wb.getWorksheet('Security Assessment');
  if (secFindings.length) {
    secSheet.addRow([]);
    const sh = secSheet.addRow(['Finding ID', 'Component', 'Source File', 'Severity', 'Status', 'Description', 'Evidence', 'Recommended Remediation']);
    sh.eachCell((c) => { c.fill = HEADER_FILL; c.font = HEADER_FONT; });
    for (const f of secFindings) {
      secSheet.addRow([f.findingId, f.component, f.sourceFile, f.severity, f.status, f.description, f.evidence, f.remediation]);
    }
  }

  // 16. Failed Test Cases
  const failed = results.filter((r) => r.status === 'FAILED');
  addTestRows(wb.addWorksheet('Failed Test Cases'), failed);

  // 17. Blocked Test Cases
  const blocked = results.filter((r) => r.status === 'BLOCKED');
  addTestRows(wb.addWorksheet('Blocked Test Cases'), blocked);

  // 18. Defect Register
  const defWs = wb.addWorksheet('Defect Register');
  defWs.columns = [
    { header: 'Defect ID', key: 'did', width: 14 },
    { header: 'Test Case ID', key: 'tid', width: 13 },
    { header: 'Defect Title', key: 'title', width: 42 },
    { header: 'Module', key: 'module', width: 24 },
    { header: 'Platform', key: 'platform', width: 24 },
    { header: 'Severity', key: 'severity', width: 11 },
    { header: 'Priority', key: 'priority', width: 10 },
    { header: 'Expected', key: 'expected', width: 32 },
    { header: 'Actual', key: 'actual', width: 42 },
    { header: 'Evidence', key: 'evidence', width: 30 },
    { header: 'Source File', key: 'source', width: 28 },
    { header: 'Status', key: 'status', width: 12 },
  ];
  styleHeaderRow(defWs);
  failed.forEach((f) => {
    defWs.addRow({
      did: `DEF-${f.id}`,
      tid: f.id,
      title: f.scenario,
      module: f.module,
      platform: f.platform,
      severity: f.severity,
      priority: f.priority,
      expected: f.expected,
      actual: f.actual,
      evidence: f.evidence,
      source: f.sourceFile,
      status: 'Open',
    });
  });

  // 19. Requirements Traceability
  const rtm = wb.addWorksheet('Requirements Traceability');
  rtm.columns = [
    { header: 'Req ID', key: 'rid', width: 12 },
    { header: 'Feature / Module', key: 'feat', width: 30 },
    { header: 'Covered Test Prefixes', key: 'tc', width: 24 },
    { header: 'Web', key: 'web', width: 10 },
    { header: 'Android', key: 'and', width: 10 },
    { header: 'Backend API', key: 'api', width: 12 },
    { header: 'Status', key: 'st', width: 16 },
  ];
  styleHeaderRow(rtm);
  [
    ['REQ-01', 'Authentication (Signup / Login / Reset / Logout)', 'AUTH, WEB, AND, VAL, SEC', 'Yes', 'Yes', 'Yes', 'Covered'],
    ['REQ-02', 'Genre Preferences (Max 4 rule)', 'API, WEB, AND, INT, VAL', 'Yes', 'Yes', 'Yes', 'Covered'],
    ['REQ-03', 'Homepage, Top Picks & Recommendations', 'API, WEB, AND, AI, PERF', 'Yes', 'Yes', 'Yes', 'Covered'],
    ['REQ-04', 'Search, Filtering, Sorting & Pagination', 'API, WEB, AND, VAL, PERF', 'Yes', 'Yes', 'Yes', 'Covered'],
    ['REQ-05', 'Story Details, Chapters & Distraction-Free Reader', 'API, WEB, AND, INT, DB', 'Yes', 'Yes', 'Yes', 'Covered'],
    ['REQ-06', 'Library (Current / Saved / Completed)', 'API, WEB, AND, INT, DB', 'Yes', 'Yes', 'Yes', 'Covered'],
    ['REQ-07', 'Writer Studio (Drafts / Publish / Edit / Delete)', 'API, WEB, AND, INT, VAL', 'Yes', 'Yes', 'Yes', 'Covered'],
    ['REQ-08', 'Cover & Profile Image Uploads (5MB / MIME)', 'API, WEB, AND, VAL, SEC', 'Yes', 'Yes', 'Yes', 'Covered'],
    ['REQ-09', 'Profile Editing & Stats Synchronization', 'API, WEB, AND, INT, DB', 'Yes', 'Yes', 'Yes', 'Covered'],
    ['REQ-10', 'Security, Accessibility, Performance & Reliability', 'SEC, ACC, PERF, REL', 'Yes', 'Audit', 'Yes', 'Covered'],
  ].forEach((row) => rtm.addRow({ rid: row[0], feat: row[1], tc: row[2], web: row[3], and: row[4], api: row[5], st: row[6] }));

  // 20. Execution History
  const histWs = wb.addWorksheet('Execution History');
  histWs.columns = [
    { header: 'Run ID', key: 'runId', width: 12 },
    { header: 'Timestamp', key: 'timestamp', width: 24 },
    { header: 'Total', key: 'total', width: 10 },
    { header: 'Executed', key: 'executed', width: 12 },
    { header: 'Passed', key: 'passed', width: 10 },
    { header: 'Failed', key: 'failed', width: 10 },
    { header: 'Blocked', key: 'blocked', width: 10 },
    { header: 'Skipped', key: 'skipped', width: 10 },
    { header: 'Pass %', key: 'passRate', width: 12 },
  ];
  styleHeaderRow(histWs);
  history.forEach((h) => histWs.addRow(h));

  // 21. Final Quality Summary
  const sum = wb.addWorksheet('Final Quality Summary');
  sum.columns = [{ header: 'Quality Gate', key: 'gate', width: 42 }, { header: 'Target', key: 'target', width: 18 }, { header: 'Actual', key: 'actual', width: 24 }, { header: 'Result', key: 'res', width: 14 }];
  styleHeaderRow(sum);
  const passed = results.filter((r) => r.status === 'PASSED').length;
  const executed = passed + failed.length;
  const passPct = executed ? Number(((passed / executed) * 100).toFixed(2)) : 0;
  [
    ['Minimum unique test cases', '>= 400', results.length, results.length >= 400 ? 'MET' : 'NOT MET'],
    ['Overall pass rate (executed)', '>= 95%', `${passPct}%`, passPct >= 95 ? 'MET' : 'NEEDS WORK'],
    ['Confirmed critical security findings', '0', secFindings.filter((f) => f.severity === 'Critical').length, secFindings.filter((f) => f.severity === 'Critical').length === 0 ? 'MET' : 'ACTION REQ'],
    ['Production customer data used', 'None (0%)', 'Isolated Synthetic SQLite DB', 'MET'],
    ['Android Appium execution', 'Device/AVD Attached', `${blocked.length} BLOCKED (no AVD running)`, blocked.length === 0 ? 'MET' : 'BLOCKED'],
  ].forEach(([gate, target, actual, res]) => sum.addRow({ gate, target, actual, res }));

  fs.mkdirSync(config.dirs.excel, { recursive: true });
  const outFile = path.join(config.dirs.excel, 'MASTER_SOFTWARE_TEST_REPORT.xlsx');
  await wb.xlsx.writeFile(outFile);
  console.log(`Excel report generated: ${outFile} (${wb.worksheets.length} worksheets)`);
  return outFile;
}

if (require.main === module) {
  generateExcelReport().catch((err) => { console.error(err); process.exit(1); });
}

module.exports = { generateExcelReport };
