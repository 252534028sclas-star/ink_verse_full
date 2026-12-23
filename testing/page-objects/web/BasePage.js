'use strict';

const { By, until } = require('selenium-webdriver');
const { config } = require('../../config/env');

class BasePage {
  constructor(driver) {
    this.driver = driver;
    this.baseUrl = config.webBaseUrl;
  }

  async open(routePath = '/') {
    const clean = routePath.startsWith('/') ? routePath : `/${routePath}`;
    await this.driver.get(`${this.baseUrl}${clean}`);
    await this.waitReady();
  }

  async waitReady(timeout = 12000) {
    await this.driver.wait(async () => {
      const rs = await this.driver.executeScript('return document.readyState');
      return rs === 'complete';
    }, timeout);
    await this.driver.wait(until.elementLocated(By.id('root')), timeout);
    await this.driver.wait(async () => {
      const htmlLen = await this.driver.executeScript(
        'return (document.getElementById("root")?.innerHTML || "").length'
      );
      return htmlLen > 20;
    }, timeout);
  }

  async waitFor(locator, timeout = 12000) {
    const el = await this.driver.wait(until.elementLocated(locator), timeout);
    await this.driver.wait(until.elementIsVisible(el), timeout);
    return el;
  }

  async click(locator, timeout = 12000) {
    const el = await this.waitFor(locator, timeout);
    await this.driver.executeScript(
      'const el = arguments[0]; const r = el.getBoundingClientRect(); if (r.top < 0 || r.bottom > window.innerHeight) el.scrollIntoView({block:"center"}); el.click();',
      el
    );
    return el;
  }

  async type(locator, text, { clear = true, timeout = 12000 } = {}) {
    const el = await this.waitFor(locator, timeout);
    await this.driver.executeScript('arguments[0].scrollIntoView({block:"center"}); arguments[0].focus();', el);
    await el.click().catch(() => {});
    if (clear) {
      const cur = await el.getAttribute('value');
      if (cur) {
        await el.clear();
      }
    }
    await el.sendKeys(String(text));
    const after = await el.getAttribute('value');
    if (after !== String(text)) {
      await this.driver.executeScript(
        `const el = arguments[0], val = arguments[1];
         const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
         const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
         setter.call(el, val);
         el.dispatchEvent(new Event('input', { bubbles: true }));
         el.dispatchEvent(new Event('change', { bubbles: true }));`,
        el,
        String(text)
      );
    }
    return el;
  }

  async textOf(locator, timeout = 12000) {
    try {
      const el = await this.waitFor(locator, timeout);
      return await el.getText();
    } catch (err) {
      if (err && err.name === 'StaleElementReferenceError') {
        const el = await this.waitFor(locator, timeout);
        return await el.getText();
      }
      throw err;
    }
  }

  async exists(locator) {
    const els = await this.driver.findElements(locator);
    return els.length > 0;
  }

  async getPathname() {
    return this.driver.executeScript('return location.pathname + location.search');
  }

  async getTitle() {
    return this.driver.getTitle();
  }
}

module.exports = { BasePage };
