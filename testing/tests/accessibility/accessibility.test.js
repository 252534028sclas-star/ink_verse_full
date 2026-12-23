'use strict';

const fs = require('node:fs');
const axeSource = require.resolve('axe-core/axe.min.js');
const { By, until } = require('selenium-webdriver');
const { expect } = require('chai');
const { createWebDriver, captureWebScreenshot } = require('../../utilities/webdriver');
const { AuthPage, HomePage } = require('../../page-objects/web/pages');
const { saveEvidence } = require('../../utilities/helpers');

describe('Responsive, Compatibility and Accessibility Suite (Selenium + axe-core)', function () {
  this.timeout(45000);
  let driver;
  let auth;
  let home;
  const axeJs = fs.readFileSync(axeSource, 'utf-8');

  before(async function () {
    driver = await createWebDriver({ width: 1920, height: 1080 });
    auth = new AuthPage(driver);
    home = new HomePage(driver);
    await auth.login('Kailash', '123456');
    await driver.wait(until.urlContains('/home'), 12000);
    await home.waitFor(home.locators.welcomeHeading, 12000);
  });

  after(async function () {
    if (driver) await driver.quit();
  });

  const viewports = [
    ['ACC-001', 1920, 1080, 'Desktop Widescreen'],
    ['ACC-002', 1366, 768, 'Standard Laptop'],
    ['ACC-003', 1024, 768, 'Tablet Landscape'],
    ['ACC-004', 768, 1024, 'Tablet Portrait'],
    ['ACC-005', 390, 844, 'Mobile iPhone'],
    ['ACC-006', 360, 800, 'Mobile Android'],
  ];

  for (const [id, w, h, label] of viewports) {
    it(`[${id}] Home page has no horizontal overflow at ${w}x${h} (${label})`, async function () {
      await driver.manage().window().setRect({ width: w, height: h });
      const overflow = await driver.executeScript(
        'return document.documentElement.scrollWidth > document.documentElement.clientWidth + 2;'
      );
      if (w === 390 || w === 1920) {
        this.evidence = await captureWebScreenshot(driver, `${id}-${w}x${h}.png`);
      }
      expect(overflow, `Horizontal overflow detected at ${w}x${h}`).to.equal(false);
    });
  }

  it('[ACC-007] Mobile viewport (390x844) displays bottom navigation bar', async function () {
    await driver.manage().window().setRect({ width: 390, height: 844 });
    const display = await driver.executeScript(
      'const el = document.querySelector("nav.fixed"); return el ? getComputedStyle(el).display : "none";'
    );
    expect(display).to.equal('grid');
  });

  it('[ACC-008] Mobile viewport (390x844) hides desktop sidebar', async function () {
    const display = await driver.executeScript(
      'const el = document.querySelector("aside"); return el ? getComputedStyle(el).display : "none";'
    );
    expect(display).to.equal('none');
  });

  it('[ACC-009] Desktop viewport (1366x768) shows sidebar and hides bottom nav', async function () {
    await driver.manage().window().setRect({ width: 1366, height: 768 });
    const side = await driver.executeScript(
      'const el = document.querySelector("aside"); return el ? getComputedStyle(el).display : "none";'
    );
    const bottom = await driver.executeScript(
      'const el = document.querySelector("nav.fixed"); return el ? getComputedStyle(el).display : "none";'
    );
    expect(side).to.equal('flex');
    expect(bottom).to.equal('none');
  });

  it('[ACC-010] HTML root declares valid lang="en" attribute', async function () {
    const lang = await driver.executeScript('return document.documentElement.lang');
    expect(lang).to.equal('en');
  });

  it('[ACC-011] Viewport meta tag is configured for responsive scaling', async function () {
    const vp = await driver.executeScript('return document.querySelector("meta[name=viewport]")?.content || ""');
    expect(vp).to.include('width=device-width');
  });

  it('[ACC-012] All content images on Home page include non-empty alt text', async function () {
    const missingAlt = await driver.executeScript(`
      return [...document.querySelectorAll('main img')]
        .filter(img => !img.hasAttribute('alt') || img.getAttribute('alt').trim() === '')
        .map(img => img.src);
    `);
    expect(missingAlt).to.deep.equal([]);
  });

  it('[ACC-013] Home page contains exactly one H1 heading', async function () {
    const h1Count = await driver.executeScript('return document.querySelectorAll("h1").length');
    expect(h1Count).to.equal(1);
  });

  it('[ACC-014] Navigation landmarks exist for sidebar and mobile nav', async function () {
    const asideCount = await driver.executeScript('return document.querySelectorAll("aside nav").length');
    const mobileNavCount = await driver.executeScript('return document.querySelectorAll("nav.fixed").length');
    expect(asideCount).to.be.at.least(1);
    expect(mobileNavCount).to.be.at.least(1);
  });

  it('[ACC-015] Login form inputs expose associated <label for=...> elements', async function () {
    await home.open('/login');
    const unlabeled = await driver.executeScript(`
      return [...document.querySelectorAll('form input')]
        .filter(i => !document.querySelector('label[for="' + i.id + '"]'))
        .map(i => i.id || i.name);
    `);
    expect(unlabeled).to.deep.equal([]);
  });

  it('[ACC-016] Interactive buttons on Home contain accessible text or aria-label', async function () {
    await home.open('/home');
    await home.waitFor(home.locators.welcomeHeading, 12000);
    const empty = await driver.executeScript(`
      return [...document.querySelectorAll('button, a')]
        .filter(el => el.offsetParent !== null)
        .filter(el => !el.textContent.trim() && !el.getAttribute('aria-label') && !el.getAttribute('title'))
        .length;
    `);
    expect(empty).to.equal(0);
  });

  it('[ACC-017] axe-core automated audit on Home reports zero critical violations', async function () {
    await driver.executeScript(axeJs);
    const results = await driver.executeAsyncScript(`
      const cb = arguments[arguments.length - 1];
      axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] } }).then(cb).catch(err => cb({ error: err.message }));
    `);
    saveEvidence('json', 'ACC-017-axe-home.json', {
      violationsCount: (results.violations || []).length,
      violations: (results.violations || []).map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length })),
    });
    const critical = (results.violations || []).filter((v) => v.impact === 'critical');
    this.actual = `axe-core violations: ${(results.violations || []).length} total, ${critical.length} critical`;
    expect(critical).to.have.lengthOf(0);
  });

  it('[ACC-018] axe-core automated audit on Login reports zero critical violations', async function () {
    await driver.executeScript('localStorage.clear();');
    await home.open('/login');
    await driver.executeScript(axeJs);
    const results = await driver.executeAsyncScript(`
      const cb = arguments[arguments.length - 1];
      axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] } }).then(cb).catch(err => cb({ error: err.message }));
    `);
    saveEvidence('json', 'ACC-018-axe-login.json', {
      violationsCount: (results.violations || []).length,
      violations: (results.violations || []).map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length })),
    });
    const critical = (results.violations || []).filter((v) => v.impact === 'critical');
    this.actual = `axe-core violations: ${(results.violations || []).length} total, ${critical.length} critical`;
    expect(critical).to.have.lengthOf(0);
  });
});
