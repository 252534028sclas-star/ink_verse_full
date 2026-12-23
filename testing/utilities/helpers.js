'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { config } = require('../config/env');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function getTestDb() {
  fs.mkdirSync(path.dirname(config.testSqlitePath), { recursive: true });
  const db = new DatabaseSync(config.testSqlitePath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');
  return db;
}

function maskSensitive(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(maskSensitive);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (/password|token|secret|authorization|cookie|api[-_]?key/i.test(k)) {
      out[k] = v ? '***REDACTED***' : '';
    } else if (v && typeof v === 'object') {
      out[k] = maskSensitive(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function saveEvidence(subdir, filename, content) {
  const dir = path.join(config.dirs.reports, subdir);
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, filename);
  if (Buffer.isBuffer(content)) {
    fs.writeFileSync(target, content);
  } else if (typeof content === 'string') {
    fs.writeFileSync(target, content, 'utf-8');
  } else {
    fs.writeFileSync(target, JSON.stringify(maskSensitive(content), null, 2), 'utf-8');
  }
  return target;
}

function uniqueId(prefix = 'qa') {
  return `${prefix}_${Date.now()}_${crypto.randomInt(1000, 9999)}`;
}

// Create a tiny valid 1x1 PNG buffer for image upload tests
function createTinyPngBuffer() {
  return Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
    'hex'
  );
}

module.exports = {
  hashPassword,
  getTestDb,
  maskSensitive,
  saveEvidence,
  uniqueId,
  createTinyPngBuffer,
};
