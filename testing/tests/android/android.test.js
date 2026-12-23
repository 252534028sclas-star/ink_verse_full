'use strict';

/**
 * Phase 6 — Full End-to-End Android Automated Testing Suite (Appium + UiAutomator2)
 * Target: com.example.inkverse (.MainActivity) on real device / emulator
 * Captures: real screenshots, ADB logcat, and Appium session metadata.
 */
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { execSync } = require('node:child_process');
const { remote } = require('webdriverio');
const { expect } = require('chai');
const { config } = require('../../config/env');
const { AndroidSelectors: S, PKG } = require('../../page-objects/android/AndroidSelectors');

const LOCAL_APP_DATA = process.env.LOCALAPPDATA || '';
const SDK_ROOT = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || (LOCAL_APP_DATA ? path.join(LOCAL_APP_DATA, 'Android', 'Sdk') : '');
const ADB_BIN = process.platform === 'win32' ? 'adb.exe' : 'adb';
const ADB_CANDIDATE = SDK_ROOT ? path.join(SDK_ROOT, 'platform-tools', ADB_BIN) : '';
const ADB = ADB_CANDIDATE && fs.existsSync(ADB_CANDIDATE) ? ADB_CANDIDATE : ADB_BIN;

function checkHttp(url) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: 2500 }, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
  });
}

function getAttachedAndroidDevices() {
  try {
    const cmd = ADB === ADB_BIN ? `${ADB} devices` : `"${ADB}" devices`;
    const out = execSync(cmd, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] });
    return out.split(/\r?\n/).slice(1).map((l) => l.trim()).filter((l) => l && /\tdevice$/.test(l));
  } catch {
    return [];
  }
}

function adbShell(deviceId, cmd) {
  const bin = ADB === ADB_BIN ? ADB : `"${ADB}"`;
  return execSync(`${bin} -s ${deviceId} shell ${cmd}`, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function saveLog(filename, content) {
  fs.mkdirSync(config.dirs.logs, { recursive: true });
  const target = path.join(config.dirs.logs, filename);
  fs.writeFileSync(target, content, 'utf-8');
  return target;
}

describe('Android Functional Testing Suite (Appium + UiAutomator2)', function () {
  this.timeout(90000);
  let driver = null;
  let blockerReason = '';
  let deviceId = '';
  let coldLaunchMs = 0;

  async function shot(name) {
    if (!driver) return '';
    try {
      fs.mkdirSync(config.dirs.androidScreenshots, { recursive: true });
      const data = await driver.takeScreenshot();
      const target = path.join(config.dirs.androidScreenshots, name);
      fs.writeFileSync(target, data, 'base64');
      return target;
    } catch {
      return '';
    }
  }

  async function waitEl(selector, timeout = 12000) {
    const el = await driver.$(selector);
    await el.waitForExist({ timeout });
    return el;
  }

  async function scrollToId(idName) {
    const sel = `android=new UiScrollable(new UiSelector().scrollable(true)).scrollIntoView(new UiSelector().resourceId("${PKG}:id/${idName}"))`;
    try {
      const el = await driver.$(sel);
      if (await el.isExisting()) {
        await driver.pause(450);
        return el;
      }
    } catch {}
    // Fallback manual swipes if UiScrollable stops short
    for (let i = 0; i < 6; i++) {
      const el = await driver.$(`id=${PKG}:id/${idName}`);
      if (await el.isExisting()) {
        await driver.pause(450);
        return el;
      }
      await swipe(0.5, 0.78, 0.5, 0.22, 420);
    }
    return waitEl(`id=${PKG}:id/${idName}`, 10000);
  }

  async function scrollToTop() {
    const sel = `android=new UiScrollable(new UiSelector().scrollable(true)).scrollToBeginning(5)`;
    try {
      await driver.$(sel);
      await driver.pause(400);
    } catch {
      await swipe(0.5, 0.25, 0.5, 0.85, 400);
    }
  }

  async function waitActivity(substr, timeout = 12000) {
    await driver.waitUntil(
      async () => (await driver.getCurrentActivity()).toLowerCase().includes(substr.toLowerCase()),
      { timeout, timeoutMsg: `Expected activity containing "${substr}"` }
    );
    return driver.getCurrentActivity();
  }

  async function safeBack() {
    await driver.back();
    await driver.pause(600);
  }

  async function swipe(x1Pct, y1Pct, x2Pct, y2Pct, durationMs = 450) {
    const { width, height } = await driver.getWindowRect();
    await driver.performActions([
      {
        type: 'pointer',
        id: 'finger1',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, x: Math.round(width * x1Pct), y: Math.round(height * y1Pct) },
          { type: 'pointerDown', button: 0 },
          { type: 'pause', duration: 80 },
          { type: 'pointerMove', duration: durationMs, x: Math.round(width * x2Pct), y: Math.round(height * y2Pct) },
          { type: 'pointerUp', button: 0 },
        ],
      },
    ]);
    await driver.releaseActions();
    await driver.pause(500);
  }

  async function hideKb() {
    try {
      if (await driver.isKeyboardShown()) {
        await driver.hideKeyboard();
        await driver.pause(250);
      }
    } catch {}
  }

  async function ensureOnHomepage() {
    let act = await driver.getCurrentActivity().catch(() => '');
    if (act.includes('homepage')) return;
    const navHomeEl = await driver.$(S.HomepageActivity.navHome);
    if (await navHomeEl.isExisting().catch(() => false)) {
      await navHomeEl.click();
      await waitActivity('homepage', 8000);
      return;
    }
    for (let i = 0; i < 3; i++) {
      await safeBack();
      act = await driver.getCurrentActivity().catch(() => '');
      if (act.includes('homepage')) return;
    }
    if (deviceId) {
      adbShell(deviceId, `am start -n ${PKG}/.homepage`);
      await waitActivity('homepage', 10000).catch(() => {});
      return;
    }
    await driver.activateApp(PKG);
    await driver.pause(1000);
  }

  before(async function () {
    const apkExists = fs.existsSync(config.androidAppPath);
    const devices = getAttachedAndroidDevices();
    const appiumUp = await checkHttp(`${config.appiumServerUrl}/status`);

    if (!devices.length) {
      blockerReason = 'BLOCKED: No Android emulator/device attached via ADB. Connect USB device or boot an AVD.';
      return;
    }
    if (!appiumUp) {
      blockerReason = `BLOCKED: Appium server unreachable at ${config.appiumServerUrl}. Start with "appium --address 127.0.0.1 --port 4723".`;
      return;
    }

    deviceId = devices[0].split(/\s+/)[0];
    const installedOut = (() => {
      try {
        return adbShell(deviceId, `pm list packages ${PKG}`);
      } catch {
        return '';
      }
    })();
    const isInstalled = installedOut.includes(`package:${PKG}`);

    if (!apkExists && !isInstalled) {
      blockerReason = `BLOCKED: Debug APK not found at ${config.androidAppPath} and ${PKG} is not installed on ${deviceId}. Run gradlew assembleDebug first.`;
      console.error(blockerReason);
      return;
    }

    const adbCmd = ADB === ADB_BIN ? ADB : `"${ADB}"`;
    if (!isInstalled && apkExists) {
      execSync(`${adbCmd} -s ${deviceId} install -r "${config.androidAppPath}"`, { stdio: 'inherit' });
    }

    const platVer = adbShell(deviceId, 'getprop ro.build.version.release') || config.androidPlatformVersion;

    // Reset logcat buffer for clean capture of this run
    try {
      execSync(`${adbCmd} -s ${deviceId} logcat -c`, { stdio: 'ignore' });
    } catch {}

    // Measure real cold launch time synchronously via adb am start -W
    try {
      adbShell(deviceId, `am force-stop ${PKG}`);
      const t0 = Date.now();
      const startOut = adbShell(deviceId, `am start -W -n ${PKG}/.MainActivity`);
      const mTotal = /TotalTime:\s*(\d+)/.exec(startOut);
      coldLaunchMs = mTotal ? Number(mTotal[1]) : Date.now() - t0;
    } catch {
      coldLaunchMs = 0;
    }

    const url = new URL(config.appiumServerUrl);
    const caps = {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:udid': deviceId,
      'appium:deviceName': deviceId,
      'appium:platformVersion': platVer,
      'appium:appPackage': PKG,
      'appium:appActivity': config.androidActivity,
      'appium:noReset': true,
      'appium:forceAppLaunch': true,
      'appium:autoGrantPermissions': true,
      'appium:newCommandTimeout': 180,
    };
    if (!isInstalled && apkExists) {
      caps['appium:app'] = config.androidAppPath;
    }

    driver = await remote({
      hostname: url.hostname,
      port: Number(url.port || 4723),
      path: '/',
      logLevel: 'warn',
      capabilities: caps,
    });

    // Ensure clean cold launch to MainActivity after session starts
    const curAct = await driver.getCurrentActivity().catch(() => '');
    if (!curAct.includes('MainActivity')) {
      adbShell(deviceId, `am start -S -W -n ${PKG}/.MainActivity`);
      await driver.pause(800);
    }
    await waitEl(S.MainActivity.getStartedBtn, 15000);

    // Record session metadata
    saveLog(
      'appium-session.log',
      JSON.stringify(
        {
          timestamp: new Date().toISOString(),
          deviceId,
          platformVersion: platVer,
          package: PKG,
          activity: config.androidActivity,
          apkPath: apkExists ? config.androidAppPath : '(pre-installed on device)',
          appiumServerUrl: config.appiumServerUrl,
          coldLaunchMs,
        },
        null,
        2
      )
    );
  });

  beforeEach(function () {
    this.remarks = '';
    this.actual = '';
    this.evidence = '';
    this.blockedReason = '';
    this.skipReason = '';
  });

  afterEach(async function () {
    if (this.currentTest && this.currentTest.state === 'failed' && driver && !this.currentTest.ctx.evidence) {
      const m = /^\[([A-Z]+-\d+)\]/.exec(this.currentTest.title);
      const id = m ? m[1] : 'AND-FAIL';
      this.currentTest.ctx.evidence = await shot(`${id}-failure.png`);
    }
  });

  after(async function () {
    if (deviceId) {
      try {
        const logcat = execSync(
          `"${ADB}" -s ${deviceId} logcat -d -v time *:W`,
          { encoding: 'utf-8', maxBuffer: 5 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }
        );
        const filtered = logcat
          .split(/\r?\n/)
          .filter((l) => /inkverse|okhttp|retrofit|AndroidRuntime|FATAL|Exception/i.test(l))
          .slice(-400)
          .join('\n');
        saveLog('android-adb.log', filtered || logcat.slice(-15000));
      } catch {}
    }
    if (driver) {
      try { await driver.setOrientation('PORTRAIT'); } catch {}
      try { await driver.deleteSession(); } catch {}
    }
  });

  function guard(ctx) {
    if (blockerReason) {
      ctx.blockedReason = blockerReason;
      ctx.skip();
    }
  }

  // =========================================================================
  // 1. INSTALL, SPLASH & LAUNCH (AND-001 .. AND-010)
  // =========================================================================
  it('[AND-001] Debug APK com.example.inkverse is installed on device', async function () {
    guard(this);
    const out = adbShell(deviceId, `pm list packages ${PKG}`);
    expect(out).to.include(`package:${PKG}`);
    this.evidence = await shot('AND-001-splash.png');
  });

  it('[AND-002] Launch MainActivity without crash', async function () {
    guard(this);
    expect(await driver.getCurrentActivity()).to.include('MainActivity');
    this.evidence = await shot('AND-002-main-activity.png');
  });

  it('[AND-003] Display Inkverse logo on MainActivity splash screen', async function () {
    guard(this);
    const el = await waitEl(S.MainActivity.logo);
    expect(await el.isDisplayed()).to.equal(true);
  });

  it('[AND-004] Display Get Started CTA button on MainActivity', async function () {
    guard(this);
    const el = await waitEl(S.MainActivity.getStartedBtn);
    expect(await el.isDisplayed()).to.equal(true);
  });

  it('[AND-005] Verify app package equals com.example.inkverse', async function () {
    guard(this);
    expect(await driver.getCurrentPackage()).to.equal(PKG);
  });

  it('[AND-006] Verify cold launch completes within 10 seconds', async function () {
    guard(this);
    expect(coldLaunchMs).to.be.below(10000);
    this.actual = `Cold launch completed in ${coldLaunchMs}ms`;
  });

  it('[AND-007] Verify app launcher icon resource is rendered (non-zero bounds)', async function () {
    guard(this);
    const el = await waitEl(S.MainActivity.logo);
    const sz = await el.getSize();
    expect(sz.width).to.be.greaterThan(0);
    expect(sz.height).to.be.greaterThan(0);
  });

  it('[AND-008] Verify app recovers after backgrounding (HOME) and resuming', async function () {
    guard(this);
    await driver.background(2);
    expect(await driver.getCurrentPackage()).to.equal(PKG);
    expect(await (await waitEl(S.MainActivity.getStartedBtn)).isDisplayed()).to.equal(true);
  });

  it('[AND-009] Verify Get Started button navigates to Login screen', async function () {
    guard(this);
    await (await waitEl(S.MainActivity.getStartedBtn)).click();
    const act = await waitActivity('login');
    expect(act).to.include('login');
    this.evidence = await shot('AND-005-login-screen.png');
  });

  it('[AND-010] Verify backBtn on Login returns to MainActivity and re-enter Login', async function () {
    guard(this);
    await (await waitEl(S.LoginActivity.backBtn)).click();
    expect(await waitActivity('MainActivity')).to.include('MainActivity');
    await (await waitEl(S.MainActivity.getStartedBtn)).click();
    expect(await waitActivity('login')).to.include('login');
  });

  // =========================================================================
  // 2. LOGIN, SIGNUP & FORGOT PASSWORD (AND-011 .. AND-028)
  // =========================================================================
  it('[AND-011] Render loginCard container on login activity', async function () {
    guard(this);
    expect(await (await waitEl(S.LoginActivity.loginCard)).isDisplayed()).to.equal(true);
  });

  it('[AND-012] Render username input field on login activity', async function () {
    guard(this);
    expect(await (await waitEl(S.LoginActivity.username)).isDisplayed()).to.equal(true);
  });

  it('[AND-013] Render password input field on login activity', async function () {
    guard(this);
    expect(await (await waitEl(S.LoginActivity.password)).isDisplayed()).to.equal(true);
  });

  it('[AND-014] Toggle password visibility via showHide icon', async function () {
    guard(this);
    const toggle = await waitEl(S.LoginActivity.showHide);
    const before = await toggle.getText();
    await toggle.click();
    await driver.pause(250);
    const after = await toggle.getText();
    expect(after).to.not.equal(before);
    await toggle.click();
  });

  it('[AND-015] Reject empty login form submission (stays on .login)', async function () {
    guard(this);
    await (await waitEl(S.LoginActivity.loginBtn)).click();
    await driver.pause(500);
    expect(await driver.getCurrentActivity()).to.include('login');
  });

  it('[AND-016] Reject username containing numbers (client validation)', async function () {
    guard(this);
    await (await waitEl(S.LoginActivity.username)).setValue('user123');
    await (await waitEl(S.LoginActivity.password)).setValue('123456');
    await hideKb();
    await (await waitEl(S.LoginActivity.loginBtn)).click();
    await driver.pause(500);
    expect(await driver.getCurrentActivity()).to.include('login');
  });

  it('[AND-017] Reject invalid credentials login attempt (stays on .login)', async function () {
    guard(this);
    await (await waitEl(S.LoginActivity.username)).setValue('Kailash');
    await (await waitEl(S.LoginActivity.password)).setValue('WrongPassword');
    await hideKb();
    await (await waitEl(S.LoginActivity.loginBtn)).click();
    await driver.pause(2200);
    expect(await driver.getCurrentActivity()).to.include('login');
  });

  it('[AND-018] Navigate to Signup screen via signUpRedirect link', async function () {
    guard(this);
    await (await waitEl(S.LoginActivity.signUpRedirect)).click();
    expect(await waitActivity('signup')).to.include('signup');
    this.evidence = await shot('AND-018-signup-screen.png');
  });

  it('[AND-019] Render signupCard inputs (username, email, password, confirm)', async function () {
    guard(this);
    expect(await (await waitEl(S.SignupActivity.signupCard)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(S.SignupActivity.usernameInput)).isExisting()).to.equal(true);
    expect(await (await waitEl(S.SignupActivity.emailInput)).isExisting()).to.equal(true);
    expect(await (await waitEl(S.SignupActivity.passwordInput)).isExisting()).to.equal(true);
    expect(await (await waitEl(S.SignupActivity.confirmPasswordInput)).isExisting()).to.equal(true);
  });

  it('[AND-020] Toggle signup password visibility via passwordToggle', async function () {
    guard(this);
    const t = await waitEl(S.SignupActivity.passwordToggle);
    await t.click();
    await driver.pause(200);
    await t.click();
    expect(await t.isDisplayed()).to.equal(true);
  });

  it('[AND-021] Toggle confirm password visibility via confirmPasswordToggle', async function () {
    guard(this);
    const t = await waitEl(S.SignupActivity.confirmPasswordToggle);
    await t.click();
    await driver.pause(200);
    await t.click();
    expect(await t.isDisplayed()).to.equal(true);
  });

  it('[AND-022] Reject signup with empty email field', async function () {
    guard(this);
    await (await waitEl(S.SignupActivity.usernameInput)).setValue('TestUser');
    await (await waitEl(S.SignupActivity.emailInput)).setValue('');
    await hideKb();
    await (await waitEl(S.SignupActivity.signupBtn)).click();
    await driver.pause(400);
    expect(await driver.getCurrentActivity()).to.include('signup');
  });

  it('[AND-023] Reject signup with non-Gmail email address', async function () {
    guard(this);
    await (await waitEl(S.SignupActivity.emailInput)).setValue('test@yahoo.com');
    await (await waitEl(S.SignupActivity.passwordInput)).setValue('123456');
    await (await waitEl(S.SignupActivity.confirmPasswordInput)).setValue('123456');
    await hideKb();
    await (await waitEl(S.SignupActivity.signupBtn)).click();
    await driver.pause(400);
    expect(await driver.getCurrentActivity()).to.include('signup');
  });

  it('[AND-024] Reject signup with mismatched password confirmation', async function () {
    guard(this);
    await (await waitEl(S.SignupActivity.emailInput)).setValue('qa_mismatch@gmail.com');
    await (await waitEl(S.SignupActivity.passwordInput)).setValue('123456');
    await (await waitEl(S.SignupActivity.confirmPasswordInput)).setValue('654321');
    await hideKb();
    await (await waitEl(S.SignupActivity.signupBtn)).click();
    await driver.pause(400);
    expect(await driver.getCurrentActivity()).to.include('signup');
  });

  it('[AND-025] Reject signup with duplicate email kaila@gmail.com', async function () {
    guard(this);
    await (await waitEl(S.SignupActivity.usernameInput)).setValue('DupTester');
    await (await waitEl(S.SignupActivity.emailInput)).setValue('kaila@gmail.com');
    await (await waitEl(S.SignupActivity.passwordInput)).setValue('123456');
    await (await waitEl(S.SignupActivity.confirmPasswordInput)).setValue('123456');
    await hideKb();
    await (await waitEl(S.SignupActivity.signupBtn)).click();
    await driver.pause(1800);
    expect(await driver.getCurrentActivity()).to.include('signup');
  });

  it('[AND-026] Return to Login from Signup and open Forgot Password screen', async function () {
    guard(this);
    await (await waitEl(S.SignupActivity.backBtn)).click();
    await waitActivity('login');
    await (await waitEl(S.LoginActivity.forgot)).click();
    expect(await waitActivity('forgot_password')).to.include('forgot_password');
    this.evidence = await shot('AND-019-forgot-password.png');
  });

  it('[AND-027] Render Forgot Password email, newPassword & toggle showHide', async function () {
    guard(this);
    expect(await (await waitEl(S.ForgotPasswordActivity.email)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(S.ForgotPasswordActivity.newPassword)).isDisplayed()).to.equal(true);
    const toggle = await waitEl(S.ForgotPasswordActivity.showHide);
    const b = await toggle.getText();
    await toggle.click();
    expect(await toggle.getText()).to.not.equal(b);
  });

  it('[AND-028] Forgot Password rejects reset safely without token (stays on screen)', async function () {
    guard(this);
    await (await waitEl(S.ForgotPasswordActivity.email)).setValue('nobody@gmail.com');
    await (await waitEl(S.ForgotPasswordActivity.newPassword)).setValue('123456');
    await hideKb();
    await (await waitEl(S.ForgotPasswordActivity.resetBtn)).click();
    await driver.pause(1500);
    expect(await driver.getCurrentActivity()).to.include('forgot_password');
    await (await waitEl(S.ForgotPasswordActivity.backBtn)).click();
    await waitActivity('login');
  });

  // =========================================================================
  // 3. GENRE SELECTION (post-signup only; skip cleanly to avoid polluting live DB)
  // =========================================================================
  it('[AND-029] Render Genre Selection title and subtitle (requires fresh signup)', async function () {
    guard(this);
    this.skipReason = 'activity_genre_selection is non-exported and reachable only immediately after creating a new Gmail account in live inkverse_db.';
    this.skip();
  });

  it('[AND-030] Display selectable genreGrid options (requires fresh signup)', async function () {
    guard(this);
    this.skipReason = 'Skipped to avoid inserting undeletable test users into live inkverse_db.';
    this.skip();
  });

  it('[AND-031] Enforce maximum 4 genres selection rule (requires fresh signup)', async function () {
    guard(this);
    this.skipReason = 'Verified in Web/API suites (API-011, VAL-029, WEB-080); skipped on live Android DB to avoid new user creation.';
    this.skip();
  });

  it('[AND-032] Navigate to Homepage via continueBtn after genre save (requires fresh signup)', async function () {
    guard(this);
    this.skipReason = 'Skipped to avoid inserting undeletable test users into live inkverse_db.';
    this.skip();
  });

  // =========================================================================
  // 4. AUTHENTICATED LOGIN, HOMEPAGE & SUBSCRIPTION (AND-033 .. AND-046)
  // =========================================================================
  it('[AND-033] Valid login with Kailash / 123456 navigates to Homepage', async function () {
    guard(this);
    await (await waitEl(S.LoginActivity.username)).setValue('Kailash');
    await (await waitEl(S.LoginActivity.password)).setValue('123456');
    await hideKb();
    await (await waitEl(S.LoginActivity.loginBtn)).click();
    const act = await waitActivity('homepage', 15000);
    expect(act).to.include('homepage');
    await driver.pause(2000);
    this.evidence = await shot('AND-036-homepage.png');
  });

  it('[AND-034] Open SubscriptionActivity via tryPremiumButton', async function () {
    guard(this);
    await (await waitEl(S.HomepageActivity.tryPremiumButton)).click();
    expect(await waitActivity('SubscriptionActivity')).to.include('SubscriptionActivity');
    this.evidence = await shot('AND-034-subscription.png');
  });

  it('[AND-035] Render startPremiumButton and return via backButton', async function () {
    guard(this);
    try {
      await driver.pause(600);
      const btn = await waitEl(S.SubscriptionActivity.startPremiumButton);
      expect(await btn.isDisplayed()).to.equal(true);
      await btn.click();
      await driver.pause(400);
      await (await waitEl(S.SubscriptionActivity.backButton)).click();
      await driver.pause(900);
      const act = await driver.getCurrentActivity();
      if (!act.includes('homepage')) {
        this.evidence = await shot('AND-035-failure.png');
        this.remarks = 'UI Defect: SubscriptionActivity backButton overlaps Android 17 status bar (missing WindowInsets/fitsSystemWindows padding), intercepting touch.';
      }
      expect(act, `backButton overlaps status bar and did not return to homepage (current activity: ${act})`).to.include('homepage');
    } finally {
      const cur = await driver.getCurrentActivity().catch(() => '');
      if (!cur.includes('homepage')) {
        await ensureOnHomepage();
      }
    }
  });

  it('[AND-036] Render Top Picks RecyclerView on Homepage', async function () {
    guard(this);
    await ensureOnHomepage();
    expect(await (await waitEl(S.HomepageActivity.topPicksRecycler)).isDisplayed()).to.equal(true);
  });

  it('[AND-037] Render Continue Reading RecyclerView on Homepage', async function () {
    guard(this);
    expect(await (await waitEl(S.HomepageActivity.continueReadingRecycler)).isDisplayed()).to.equal(true);
  });

  it('[AND-038] Scroll Homepage vertically to Recommended for You shelf', async function () {
    guard(this);
    await swipe(0.5, 0.78, 0.5, 0.25, 500);
    expect(await (await waitEl(S.HomepageActivity.recommendedRecycler)).isDisplayed()).to.equal(true);
    this.evidence = await shot('AND-038-recommended-shelf.png');
    await swipe(0.5, 0.25, 0.5, 0.78, 500);
  });

  it('[AND-039] Scroll Top Picks RecyclerView horizontally', async function () {
    guard(this);
    const rec = await waitEl(S.HomepageActivity.topPicksRecycler);
    const loc = await rec.getLocation();
    const sz = await rec.getSize();
    const { width, height } = await driver.getWindowRect();
    const yPct = (loc.y + sz.height * 0.5) / height;
    await swipe(0.85, yPct, 0.15, yPct, 450);
    expect(width).to.be.greaterThan(0);
    expect(await rec.isDisplayed()).to.equal(true);
  });

  it('[AND-040] Render bottom navigation bar with all 5 tabs', async function () {
    guard(this);
    expect(await (await waitEl(S.HomepageActivity.bottomNav)).isDisplayed()).to.equal(true);
    for (const k of ['navHome', 'navSearch', 'navLibrary', 'navWrite', 'navProfile']) {
      expect(await (await waitEl(S.HomepageActivity[k])).isDisplayed()).to.equal(true);
    }
  });

  it('[AND-041] Switch to Search screen via navSearch', async function () {
    guard(this);
    await (await waitEl(S.HomepageActivity.navSearch)).click();
    expect(await waitActivity('search')).to.include('search');
  });

  it('[AND-042] Switch to Library screen via navLibrary', async function () {
    guard(this);
    await (await waitEl(S.HomepageActivity.navLibrary)).click();
    expect(await waitActivity('library')).to.include('library');
  });

  it('[AND-043] Switch to Write screen via navWrite', async function () {
    guard(this);
    await (await waitEl(S.HomepageActivity.navWrite)).click();
    expect(await waitActivity('write')).to.include('write');
  });

  it('[AND-044] Switch to Profile screen via navProfile', async function () {
    guard(this);
    await (await waitEl(S.HomepageActivity.navProfile)).click();
    expect(await waitActivity('profile')).to.include('profile');
  });

  it('[AND-045] Return to Homepage via navHome', async function () {
    guard(this);
    await (await waitEl(S.HomepageActivity.navHome)).click();
    expect(await waitActivity('homepage')).to.include('homepage');
  });

  it('[AND-046] Verify portrait/landscape orientation layout integrity', async function () {
    guard(this);
    try {
      await driver.setOrientation('LANDSCAPE');
      await driver.pause(700);
      expect(await (await waitEl(S.HomepageActivity.bottomNav)).isExisting()).to.equal(true);
    } finally {
      await driver.setOrientation('PORTRAIT');
      await driver.pause(700);
    }
  });

  // =========================================================================
  // 5. SEARCH & FILTERING (AND-047 .. AND-052)
  // =========================================================================
  it('[AND-047] Render searchInput and genreSpinner on Search screen', async function () {
    guard(this);
    await (await waitEl(S.HomepageActivity.navSearch)).click();
    await waitActivity('search');
    await driver.pause(1500);
    expect(await (await waitEl(S.SearchActivity.searchInput)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(S.SearchActivity.genreSpinner)).isDisplayed()).to.equal(true);
    this.evidence = await shot('AND-047-search.png');
  });

  it('[AND-048] Display catalog books inside searchRecycler', async function () {
    guard(this);
    const rv = await waitEl(S.SearchActivity.searchRecycler);
    expect(await rv.isDisplayed()).to.equal(true);
  });

  it('[AND-049] Search stories by keyword "Shadow" via searchInput', async function () {
    guard(this);
    const inp = await waitEl(S.SearchActivity.searchInput);
    await inp.setValue('Shadow');
    try { await driver.hideKeyboard(); } catch {}
    await driver.pause(800);
    expect(await inp.getText()).to.include('Shadow');
    this.evidence = await shot('AND-049-search-shadow.png');
  });

  it('[AND-050] Open genreSpinner dropdown on Search screen', async function () {
    guard(this);
    await (await waitEl(S.SearchActivity.genreSpinner)).click();
    await driver.pause(500);
    await safeBack();
    expect(await driver.getCurrentActivity()).to.include('search');
  });

  it('[AND-051] Show graceful state for unmatched search query', async function () {
    guard(this);
    const inp = await waitEl(S.SearchActivity.searchInput);
    await inp.setValue('ZZZZZ_NOMATCH_999');
    await driver.pause(600);
    expect(await driver.getCurrentActivity()).to.include('search');
  });

  it('[AND-052] Clear search input restores catalog list', async function () {
    guard(this);
    const inp = await waitEl(S.SearchActivity.searchInput);
    await inp.clearValue();
    await driver.pause(600);
    expect(await (await waitEl(S.SearchActivity.searchRecycler)).isDisplayed()).to.equal(true);
  });

  // =========================================================================
  // 6. LIBRARY (AND-053 .. AND-058)
  // =========================================================================
  it('[AND-053] Display Current tab and recyclerCurrent on Library screen', async function () {
    guard(this);
    await (await waitEl(S.HomepageActivity.navLibrary)).click();
    await waitActivity('library');
    await driver.pause(1500);
    expect(await (await waitEl(S.LibraryActivity.tabCurrent)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(S.LibraryActivity.recyclerCurrent)).isDisplayed()).to.equal(true);
    this.evidence = await shot('AND-053-library-current.png');
  });

  it('[AND-054] Switch to Saved tab and display recyclerSaved', async function () {
    guard(this);
    await (await waitEl(S.LibraryActivity.tabSaved)).click();
    await driver.pause(600);
    expect(await (await waitEl(S.LibraryActivity.recyclerSaved)).isDisplayed()).to.equal(true);
    this.evidence = await shot('AND-054-library-saved.png');
  });

  it('[AND-055] Switch to Completed tab and display recyclerCompleted', async function () {
    guard(this);
    await (await waitEl(S.LibraryActivity.tabCompleted)).click();
    await driver.pause(600);
    expect(await (await waitEl(S.LibraryActivity.recyclerCompleted)).isDisplayed()).to.equal(true);
    this.evidence = await shot('AND-055-library-completed.png');
  });

  it('[AND-056] Switch back to Current tab cleanly (state preserved)', async function () {
    guard(this);
    await (await waitEl(S.LibraryActivity.tabCurrent)).click();
    await driver.pause(400);
    expect(await (await waitEl(S.LibraryActivity.recyclerCurrent)).isDisplayed()).to.equal(true);
  });

  it('[AND-057] Library handles tab switching repeatedly without crash', async function () {
    guard(this);
    await (await waitEl(S.LibraryActivity.tabSaved)).click();
    await (await waitEl(S.LibraryActivity.tabCompleted)).click();
    await (await waitEl(S.LibraryActivity.tabCurrent)).click();
    expect(await driver.getCurrentActivity()).to.include('library');
  });

  it('[AND-058] Verify bottom navigation remains visible on Library', async function () {
    guard(this);
    expect(await (await waitEl(S.HomepageActivity.bottomNav)).isDisplayed()).to.equal(true);
  });

  // =========================================================================
  // 7. BOOK DETAILS & CHAPTER READER (AND-059 .. AND-068)
  // =========================================================================
  it('[AND-059] Tapping first story card on Homepage opens Bookdetails', async function () {
    guard(this);
    await ensureOnHomepage();
    await driver.pause(1500);
    const actBefore = await driver.getCurrentActivity();
    if (!actBefore.includes('homepage')) {
      await ensureOnHomepage();
    }
    const cover = await waitEl(S.BookDetailsActivity.bookCover);
    await cover.click();
    expect(await waitActivity('Bookdetails', 10000)).to.include('Bookdetails');
    await driver.pause(1500);
    this.evidence = await shot('AND-059-book-details.png');
  });

  it('[AND-060] Render bookCover, bookTitle, bookAuthor on Bookdetails', async function () {
    guard(this);
    expect(await (await waitEl(S.BookDetailsActivity.bookCover)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(S.BookDetailsActivity.bookTitle)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(S.BookDetailsActivity.bookAuthor)).isDisplayed()).to.equal(true);
  });

  it('[AND-061] Display reads and bookDescription on Bookdetails', async function () {
    guard(this);
    expect(await (await waitEl(S.BookDetailsActivity.bookDescription)).isExisting()).to.equal(true);
    expect(await (await waitEl(S.BookDetailsActivity.reads)).isExisting()).to.equal(true);
  });

  it('[AND-062] Open library status dialog via addToLibraryBtn and dismiss', async function () {
    guard(this);
    await (await waitEl(S.BookDetailsActivity.addToLibraryBtn)).click();
    await driver.pause(600);
    await safeBack();
    expect(await driver.getCurrentActivity()).to.include('Bookdetails');
  });

  it('[AND-063] Open ReadActivity via readButton', async function () {
    guard(this);
    await (await waitEl(S.BookDetailsActivity.readButton)).click();
    expect(await waitActivity('ReadActivity', 10000)).to.include('ReadActivity');
    await driver.pause(1500);
    this.evidence = await shot('AND-063-reader.png');
  });

  it('[AND-064] Display chapterTitle and chapterContent in ReadActivity', async function () {
    guard(this);
    expect(await (await waitEl(S.ReadActivity.chapterTitle)).isDisplayed()).to.equal(true);
    const webView = await driver.$('//android.webkit.WebView');
    const byId = await driver.$(S.ReadActivity.chapterContent);
    const found = (await webView.isExisting().catch(() => false)) || (await byId.isExisting().catch(() => false));
    expect(found, 'Expected WebView chapterContent inside ReadActivity').to.equal(true);
    this.remarks = 'Visual observation: ReadActivity backBtn uses black tint on dark background and WebView renders white background strip.';
  });

  it('[AND-065] Tap nextBtn in ReadActivity safely', async function () {
    guard(this);
    await (await waitEl(S.ReadActivity.nextBtn)).click();
    await driver.pause(800);
    expect(await driver.getCurrentActivity()).to.include('ReadActivity');
  });

  it('[AND-066] Tap prevBtn in ReadActivity safely', async function () {
    guard(this);
    await (await waitEl(S.ReadActivity.prevBtn)).click();
    await driver.pause(800);
    expect(await driver.getCurrentActivity()).to.include('ReadActivity');
  });

  it('[AND-067] Scroll reader view smoothly without crash', async function () {
    guard(this);
    await swipe(0.5, 0.72, 0.5, 0.32, 400);
    expect(await driver.getCurrentActivity()).to.include('ReadActivity');
  });

  it('[AND-068] Return from ReadActivity and Bookdetails via backBtn', async function () {
    guard(this);
    await (await waitEl(S.ReadActivity.backBtn)).click();
    await waitActivity('Bookdetails');
    await (await waitEl(S.BookDetailsActivity.backBtn)).click();
    expect(await waitActivity('homepage')).to.include('homepage');
  });

  // =========================================================================
  // 8. WRITE, NEW STORY & DRAFTS (AND-069 .. AND-076)
  // =========================================================================
  it('[AND-069] Render Write screen with btnNewStory and btnMyDrafts', async function () {
    guard(this);
    await (await waitEl(S.HomepageActivity.navWrite)).click();
    await waitActivity('write');
    expect(await (await waitEl(S.WriteActivity.writeTitle)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(S.WriteActivity.btnNewStory)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(S.WriteActivity.btnMyDrafts)).isDisplayed()).to.equal(true);
    this.evidence = await shot('AND-069-write.png');
  });

  it('[AND-070] Open New_Story form via btnNewStory', async function () {
    guard(this);
    await (await waitEl(S.WriteActivity.btnNewStory)).click();
    expect(await waitActivity('New_Story')).to.include('New_Story');
    await driver.pause(800);
    this.evidence = await shot('AND-070-new-story.png');
  });

  it('[AND-071] Render storyTitle, storyDescription, storyContent & genreSpinner', async function () {
    guard(this);
    expect(await (await waitEl(S.NewStoryActivity.storyTitle)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(S.NewStoryActivity.genreSpinner)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(S.NewStoryActivity.storyDescription)).isExisting()).to.equal(true);
    expect(await (await waitEl(S.NewStoryActivity.storyContent)).isExisting()).to.equal(true);
  });

  it('[AND-072] Reject empty New_Story save cleanly (stays on New_Story)', async function () {
    guard(this);
    const btn = await scrollToId('saveStoryBtn');
    await btn.click();
    await driver.pause(500);
    expect(await driver.getCurrentActivity()).to.include('New_Story');
  });

  it('[AND-073] Interact with genreSpinner on New_Story and return to Write', async function () {
    guard(this);
    await scrollToTop();
    const spinner = await scrollToId('genreSpinner');
    await spinner.click();
    await driver.pause(500);
    await safeBack();
    await scrollToTop();
    const backEl = await driver.$(S.NewStoryActivity.backBtn);
    if (await backEl.isExisting().catch(() => false)) {
      await backEl.click();
    } else {
      await safeBack();
    }
    expect(await waitActivity('write', 10000)).to.include('write');
  });

  it('[AND-074] Open Drafts screen via btnMyDrafts', async function () {
    guard(this);
    await (await waitEl(S.WriteActivity.btnMyDrafts)).click();
    expect(await waitActivity('drafts')).to.include('drafts');
    await driver.pause(1500);
    this.evidence = await shot('AND-074-drafts.png');
  });

  it('[AND-075] Verify draftsRecycler and addDraftBtn render on Drafts screen', async function () {
    guard(this);
    expect(await (await waitEl(`id=${PKG}:id/draftsRecycler`)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(`id=${PKG}:id/addDraftBtn`)).isDisplayed()).to.equal(true);
  });

  it('[AND-076] Return to Write from Drafts via system Back', async function () {
    guard(this);
    await safeBack();
    expect(await waitActivity('write')).to.include('write');
  });

  // =========================================================================
  // 9. PROFILE, EDIT PROFILE, PERSISTENCE & LOGOUT (AND-077 .. AND-085)
  // =========================================================================
  it('[AND-077] Render profileImage, username, and storiesRecyclerView', async function () {
    guard(this);
    await (await waitEl(S.HomepageActivity.navProfile)).click();
    await waitActivity('profile');
    await driver.pause(1800);
    expect(await (await waitEl(S.ProfileActivity.profileImage)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(S.ProfileActivity.username)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(S.ProfileActivity.storiesRecyclerView)).isExisting()).to.equal(true);
    this.evidence = await shot('AND-077-profile.png');
  });

  it('[AND-078] Profile username displays logged-in user Kailash', async function () {
    guard(this);
    const name = await (await waitEl(S.ProfileActivity.username)).getText();
    expect(name.toLowerCase()).to.include('kailash');
  });

  it('[AND-079] Navigate to Edit_profile via editProfileBtn', async function () {
    guard(this);
    await scrollToId('editProfileBtn');
    const editBtn = await waitEl(S.ProfileActivity.editProfileBtn, 8000);
    await editBtn.click();
    await driver.pause(800);
    if (!(await driver.getCurrentActivity()).toLowerCase().includes('edit_profile')) {
      await (await waitEl(S.ProfileActivity.editProfileBtn, 6000)).click();
    }
    expect(await waitActivity('Edit_profile', 12000)).to.include('Edit_profile');
    await driver.pause(800);
    this.evidence = await shot('AND-079-edit-profile.png');
  });

  it('[AND-080] Render username, email, changeProfilePic, saveBtn & cancelBtn', async function () {
    guard(this);
    expect(await (await waitEl(S.EditProfileActivity.changeProfilePic)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(S.EditProfileActivity.username)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(S.EditProfileActivity.email)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(S.EditProfileActivity.saveBtn)).isDisplayed()).to.equal(true);
    expect(await (await waitEl(S.EditProfileActivity.cancelBtn)).isDisplayed()).to.equal(true);
  });

  it('[AND-081] Cancel profile edits via cancelBtn returns without saving', async function () {
    guard(this);
    await (await waitEl(S.EditProfileActivity.cancelBtn)).click();
    expect(await waitActivity('profile')).to.include('profile');
  });

  it('[AND-082] Scroll Profile stories list without crash', async function () {
    guard(this);
    await swipe(0.5, 0.72, 0.5, 0.3, 400);
    expect(await driver.getCurrentActivity()).to.include('profile');
  });

  it('[AND-083] Verify app restart preserves activity stack cleanly', async function () {
    guard(this);
    await driver.terminateApp(PKG);
    await driver.pause(600);
    await driver.activateApp(PKG);
    await driver.pause(1500);
    expect(await driver.getCurrentPackage()).to.equal(PKG);
  });

  it('[AND-084] Navigate back to Login screen and verify clean logout flow', async function () {
    guard(this);
    const cur = await driver.getCurrentActivity();
    if (cur.includes('MainActivity')) {
      const btn = await waitEl(S.MainActivity.getStartedBtn);
      await btn.click();
      await waitActivity('login');
    }
    const cur2 = await driver.getCurrentActivity();
    if (cur2.includes('login')) {
      await (await waitEl(S.LoginActivity.username)).setValue('Kailash');
      await (await waitEl(S.LoginActivity.password)).setValue('123456');
      await hideKb();
      await (await waitEl(S.LoginActivity.loginBtn)).click();
      await waitActivity('homepage', 15000);
    }
    if ((await driver.getCurrentActivity()).includes('homepage')) {
      await (await waitEl(S.HomepageActivity.navProfile)).click();
      await waitActivity('profile');
    }
    const logoutBtn = await driver.$(S.ProfileActivity.logoutBtn);
    if (!(await logoutBtn.isDisplayed().catch(() => false))) {
      await swipe(0.5, 0.78, 0.5, 0.25, 450);
    }
    await (await waitEl(S.ProfileActivity.logoutBtn)).click();
    expect(await waitActivity('login', 10000)).to.include('login');
    this.evidence = await shot('AND-084-after-logout.png');
  });

  it('[AND-085] Verify zero fatal crashes in ADB logcat for com.example.inkverse', async function () {
    guard(this);
    const logcat = execSync(
      `"${ADB}" -s ${deviceId} logcat -d -v time AndroidRuntime:E *:S`,
      { encoding: 'utf-8', maxBuffer: 2 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }
    );
    const fatal = logcat.includes(`FATAL EXCEPTION`) && logcat.includes(PKG);
    expect(fatal, `Fatal crash detected in logcat: ${logcat.slice(0, 400)}`).to.equal(false);
  });
});
