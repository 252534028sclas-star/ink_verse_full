'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../config/env');

// Structured result collector used across all test suites to feed Excel, HTML & Defect reports
class ResultStore {
  constructor() {
    this.resultsPath = path.join(config.dirs.json, 'master-results.json');
    this.metaPath = path.join(config.dirs.json, 'test-metadata.json');
  }

  loadMetadata() {
    if (!fs.existsSync(this.metaPath)) return [];
    return JSON.parse(fs.readFileSync(this.metaPath, 'utf-8'));
  }

  saveSuiteResults(suiteName, entries) {
    fs.mkdirSync(config.dirs.json, { recursive: true });
    const suiteFile = path.join(config.dirs.json, `${suiteName}-results.json`);
    fs.writeFileSync(suiteFile, JSON.stringify(entries, null, 2), 'utf-8');
    return suiteFile;
  }
}

module.exports = { ResultStore };
