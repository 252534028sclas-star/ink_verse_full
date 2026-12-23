'use strict';

const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const TESTING_ROOT = path.resolve(__dirname, '..');
const WEB_ROOT = path.resolve(TESTING_ROOT, '..');
const REPO_ANDROID = path.join(WEB_ROOT, 'android');
const REPO_BACKEND = path.join(WEB_ROOT, 'backend');

const config = {
  testingRoot: TESTING_ROOT,
  webRoot: WEB_ROOT,
  webBaseUrl: (process.env.WEB_BASE_URL || 'http://127.0.0.1:3100').replace(/\/$/, ''),
  apiBaseUrl: (process.env.API_BASE_URL || 'http://127.0.0.1:3100').replace(/\/$/, ''),
  testServerPort: Number(process.env.TEST_SERVER_PORT || 3100),
  testServerHost: process.env.TEST_SERVER_HOST || '127.0.0.1',
  testSqlitePath: path.resolve(TESTING_ROOT, process.env.TEST_SQLITE_PATH || './data/test_inkverse.sqlite'),
  androidProjectPath: process.env.ANDROID_PROJECT_PATH || (fs.existsSync(REPO_ANDROID) ? REPO_ANDROID : 'C:/Users/charu/AndroidStudioProjects/inkverse'),
  androidAppPath: process.env.ANDROID_APP_PATH || (fs.existsSync(REPO_ANDROID) ? path.join(REPO_ANDROID, 'app/build/outputs/apk/debug/app-debug.apk') : 'C:/Users/charu/AndroidStudioProjects/inkverse/app/build/outputs/apk/debug/app-debug.apk'),
  androidPackage: process.env.ANDROID_PACKAGE || 'com.example.inkverse',
  androidActivity: process.env.ANDROID_ACTIVITY || '.MainActivity',
  appiumServerUrl: process.env.APPIUM_SERVER_URL || 'http://127.0.0.1:4723',
  androidDeviceName: process.env.ANDROID_DEVICE_NAME || 'emulator-5554',
  androidPlatformVersion: process.env.ANDROID_PLATFORM_VERSION || '16',
  phpBackendPath: process.env.PHP_BACKEND_PATH || (fs.existsSync(REPO_BACKEND) ? REPO_BACKEND : 'C:/xampp/htdocs/inkverse/inkverse'),
  testEnv: process.env.TEST_ENV || 'test',
  browser: (process.env.BROWSER || 'chrome').toLowerCase(),
  headless: String(process.env.HEADLESS || 'true').toLowerCase() === 'true',
  timeout: Number(process.env.TEST_TIMEOUT || 30000),
  perfMaxErrorRate: Number(process.env.PERF_MAX_ERROR_RATE || 0.05),
  perfMaxP95Ms: Number(process.env.PERF_MAX_P95_MS || 1500),
  users: {
    reader: {
      username: process.env.TEST_USER_USERNAME || 'qa_reader',
      email: process.env.TEST_USER_EMAIL || 'qa_reader@inkverse.local',
      password: process.env.TEST_USER_PASSWORD || 'QaReader@2026!',
    },
    author: {
      username: process.env.TEST_USER2_USERNAME || 'qa_author',
      email: process.env.TEST_USER2_EMAIL || 'qa_author@inkverse.local',
      password: process.env.TEST_USER2_PASSWORD || 'QaAuthor@2026!',
    },
    admin: {
      email: process.env.TEST_ADMIN_EMAIL || 'qa_admin@inkverse.local',
      password: process.env.TEST_ADMIN_PASSWORD || 'QaAdmin@2026!',
    },
  },
  mysql: {
    host: process.env.TEST_DB_HOST || '127.0.0.1',
    port: Number(process.env.TEST_DB_PORT || 3306),
    database: process.env.TEST_DB_NAME || 'inkverse_test_db',
    user: process.env.TEST_DB_USER || 'root',
    password: process.env.TEST_DB_PASSWORD || '',
  },
  dirs: {
    reports: path.join(TESTING_ROOT, 'reports'),
    excel: path.join(TESTING_ROOT, 'reports', 'excel'),
    html: path.join(TESTING_ROOT, 'reports', 'html'),
    json: path.join(TESTING_ROOT, 'reports', 'json'),
    junit: path.join(TESTING_ROOT, 'reports', 'junit'),
    webScreenshots: path.join(TESTING_ROOT, 'reports', 'screenshots', 'web'),
    androidScreenshots: path.join(TESTING_ROOT, 'reports', 'screenshots', 'android'),
    logs: path.join(TESTING_ROOT, 'reports', 'logs'),
    performance: path.join(TESTING_ROOT, 'reports', 'performance'),
    security: path.join(TESTING_ROOT, 'reports', 'security'),
    docs: path.join(TESTING_ROOT, 'documentation'),
  },
};

function assertSafeTestEnvironment() {
  const lowerUrl = `${config.webBaseUrl} ${config.apiBaseUrl}`.toLowerCase();
  const isLocal =
    lowerUrl.includes('127.0.0.1') ||
    lowerUrl.includes('localhost');
  if (config.testEnv.toLowerCase() === 'production' || !isLocal) {
    throw new Error(
      `SAFETY STOP: Refusing to run tests against non-local or production target: ${config.webBaseUrl}`
    );
  }
}

module.exports = { config, assertSafeTestEnvironment };
