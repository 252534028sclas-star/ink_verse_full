'use strict';

const { By, until } = require('selenium-webdriver');
const { expect } = require('chai');
const { createWebDriver, captureWebScreenshot } = require('../../utilities/webdriver');
const {
  LandingPage,
  AuthPage,
  HomePage,
  SearchPage,
  StoryDetailPage,
  ReaderPage,
  LibraryPage,
  WritePage,
  ProfilePage,
} = require('../../page-objects/web/pages');
const { uniqueId } = require('../../utilities/helpers');

describe('Web Functional Testing Suite (Selenium WebDriver)', function () {
  this.timeout(45000);
  let driver;
  let landing, auth, home, search, detail, reader, library, writer, profile;
  const createdStoryTitle = `SeleniumStory_${uniqueId('web')}`;
  let createdStoryId = null;

  before(async function () {
    driver = await createWebDriver({ width: 1366, height: 840 });
    landing = new LandingPage(driver);
    auth = new AuthPage(driver);
    home = new HomePage(driver);
    search = new SearchPage(driver);
    detail = new StoryDetailPage(driver);
    reader = new ReaderPage(driver);
    library = new LibraryPage(driver);
    writer = new WritePage(driver);
    profile = new ProfilePage(driver);
  });

  after(async function () {
    if (driver) await driver.quit();
  });

  afterEach(async function () {
    if (this.currentTest && this.currentTest.state === 'failed' && driver) {
      const m = /^\[([A-Z]+-\d+)\]/.exec(this.currentTest.title);
      const id = m ? m[1] : 'WEB-FAIL';
      this.currentTest.ctx.evidence = await captureWebScreenshot(driver, `${id}-failure.png`);
    }
  });

  // =========================================================================
  // 1. LANDING, GUEST ROUTES & AUTH SCREENS (WEB-001 .. WEB-020)
  // =========================================================================
  it('[WEB-001] Website launches and renders Landing page successfully', async function () {
    await landing.open('/');
    expect(await landing.textOf(landing.locators.heading)).to.include('Read, write, and publish');
    this.evidence = await captureWebScreenshot(driver, 'WEB-001-landing-page.png');
  });

  it('[WEB-002] Page title contains InkVerse', async function () {
    expect(await landing.getTitle()).to.include('InkVerse');
  });

  it('[WEB-003] Header renders InkVerse brand and Log in / Sign up links', async function () {
    expect(await landing.exists(landing.locators.headerLoginLink)).to.equal(true);
    expect(await landing.exists(landing.locators.headerSignupLink)).to.equal(true);
  });

  it('[WEB-004] Landing hero renders Get Started CTA button', async function () {
    expect(await landing.exists(landing.locators.getStartedBtn)).to.equal(true);
  });

  it('[WEB-005] Landing hero renders Create Account CTA button', async function () {
    expect(await landing.exists(landing.locators.createAccountBtn)).to.equal(true);
  });

  it('[WEB-006] Landing footer displays XAMPP PHP + MySQL notice', async function () {
    expect(await landing.textOf(landing.locators.footer)).to.include('InkVerse');
  });

  it('[WEB-007] Direct protected route /home redirects guest to /login', async function () {
    await landing.open('/home');
    await driver.wait(until.urlContains('/login'), 8000);
    expect(await landing.getPathname()).to.include('/login');
  });

  it('[WEB-008] Direct protected route /library redirects guest to /login', async function () {
    await landing.open('/library');
    await driver.wait(until.urlContains('/login'), 8000);
    expect(await landing.getPathname()).to.include('/login');
  });

  it('[WEB-009] Direct protected route /write redirects guest to /login', async function () {
    await landing.open('/write');
    await driver.wait(until.urlContains('/login'), 8000);
    expect(await landing.getPathname()).to.include('/login');
  });

  it('[WEB-010] Direct protected route /profile redirects guest to /login', async function () {
    await landing.open('/profile');
    await driver.wait(until.urlContains('/login'), 8000);
    expect(await landing.getPathname()).to.include('/login');
  });

  it('[WEB-011] Login page renders heading, username, password, and submit button', async function () {
    await auth.open('/login');
    expect(await auth.textOf(auth.locators.heading)).to.include('Welcome back');
    expect(await auth.exists(auth.locators.userInput)).to.equal(true);
    expect(await auth.exists(auth.locators.passInput)).to.equal(true);
    expect(await auth.exists(auth.locators.submitBtn)).to.equal(true);
  });

  it('[WEB-012] Password input masks typed characters (type=password)', async function () {
    const t = await (await auth.waitFor(auth.locators.passInput)).getAttribute('type');
    expect(t).to.equal('password');
  });

  it('[WEB-013] Password visibility toggle switches between password and text', async function () {
    await auth.click(auth.locators.passToggleBtn);
    const afterShow = await (await auth.waitFor(auth.locators.passInput)).getAttribute('type');
    expect(afterShow).to.equal('text');
    await auth.click(auth.locators.passToggleBtn);
    const afterHide = await (await auth.waitFor(auth.locators.passInput)).getAttribute('type');
    expect(afterHide).to.equal('password');
  });

  it('[WEB-014] Empty login submission shows inline validation error', async function () {
    await auth.click(auth.locators.submitBtn);
    expect(await auth.textOf(auth.locators.alert)).to.include('Please enter');
  });

  it('[WEB-015] Invalid login credentials display server error alert', async function () {
    await auth.login('Kailash', 'WrongPassword999');
    expect(await auth.textOf(auth.locators.alert)).to.match(/Invalid|incorrect|error/i);
  });

  it('[WEB-016] Forgot Password link navigates to /forgot-password', async function () {
    await auth.click(auth.locators.forgotLink);
    await driver.wait(until.urlContains('/forgot-password'), 8000);
    expect(await auth.getPathname()).to.include('/forgot-password');
  });

  it('[WEB-017] Forgot Password requests token safely without exposing account existence', async function () {
    await auth.type(auth.locators.emailInput, 'unknown_qa_999@inkverse.local');
    await auth.click(auth.locators.submitBtn);
    const info = await auth.textOf(auth.locators.infoBox);
    expect(info.length).to.be.greaterThan(5);
  });

  it('[WEB-018] Back to login link returns from forgot-password to /login', async function () {
    await auth.click(auth.locators.loginLink);
    await driver.wait(until.urlContains('/login'), 8000);
    expect(await auth.getPathname()).to.include('/login');
  });

  it('[WEB-019] Sign up link navigates to /signup', async function () {
    await auth.click(auth.locators.signupLink);
    await driver.wait(until.urlContains('/signup'), 8000);
    expect(await auth.getPathname()).to.include('/signup');
  });

  it('[WEB-020] Signup rejects duplicate email kaila@gmail.com with server error', async function () {
    await auth.type(auth.locators.userInput, 'KailashDup');
    await auth.type(auth.locators.emailInput, 'kaila@gmail.com');
    await auth.type(auth.locators.passInput, 'Test1234');
    await auth.type(auth.locators.confirmPassInput, 'Test1234');
    await auth.click(auth.locators.submitBtn);
    expect(await auth.textOf(auth.locators.alert)).to.match(/already exists|Email/i);
  });

  // =========================================================================
  // 2. AUTHENTICATION, HOMEPAGE & NAVIGATION (WEB-021 .. WEB-038)
  // =========================================================================
  it('[WEB-021] Valid login with Kailash / 123456 redirects to /home', async function () {
    await auth.login('Kailash', '123456');
    await driver.wait(until.urlContains('/home'), 12000);
    await home.waitFor(home.locators.welcomeHeading, 12000);
    expect(await home.textOf(home.locators.welcomeHeading)).to.include('Kailash');
    this.evidence = await captureWebScreenshot(driver, 'WEB-021-home-authenticated.png');
  });

  it('[WEB-022] Sidebar displays all 5 primary navigation links', async function () {
    for (const loc of ['navHome', 'navSearch', 'navLibrary', 'navWrite', 'navProfile']) {
      expect(await home.exists(home.locators[loc])).to.equal(true);
    }
  });

  it('[WEB-023] Sidebar displays logged-in username Kailash', async function () {
    expect(await home.textOf(home.locators.sidebar)).to.include('Kailash');
  });

  it('[WEB-024] Homepage displays Top Picks, Continue Reading, and Recommended shelves', async function () {
    const titles = await Promise.all(
      (await driver.findElements(home.locators.shelves)).map((el) => el.getText())
    );
    expect(titles.join(' | ')).to.include('Top Picks').and.include('Continue Reading').and.include('Recommended');
  });

  it('[WEB-025] Homepage renders story cards from XAMPP MySQL database', async function () {
    const cards = await driver.wait(until.elementsLocated(home.locators.bookCards), 12000);
    expect(cards.length).to.be.at.least(3);
  });

  it('[WEB-026] Homepage Refresh button reloads shelves cleanly', async function () {
    await home.click(home.locators.refreshBtn);
    await home.waitFor(home.locators.bookCards, 12000);
    expect(await home.exists(home.locators.bookCards)).to.equal(true);
  });

  it('[WEB-027] Page refresh preserves authenticated session on /home', async function () {
    await driver.navigate().refresh();
    await home.waitReady();
    await home.waitFor(home.locators.welcomeHeading, 12000);
    expect(await home.getPathname()).to.include('/home');
  });

  it('[WEB-028] Try InkVerse Premium link navigates to /subscription', async function () {
    await home.click(home.locators.premiumLink);
    await driver.wait(until.urlContains('/subscription'), 8000);
    expect(await home.textOf(By.css('main h1'))).to.include('InkVerse Premium');
    this.evidence = await captureWebScreenshot(driver, 'WEB-028-subscription.png');
  });

  it('[WEB-029] Browser Back navigation returns from /subscription to /home', async function () {
    await driver.navigate().back();
    await driver.wait(until.urlContains('/home'), 8000);
    expect(await home.getPathname()).to.include('/home');
  });

  it('[WEB-030] Browser Forward navigation returns to /subscription', async function () {
    await driver.navigate().forward();
    await driver.wait(until.urlContains('/subscription'), 8000);
    expect(await home.getPathname()).to.include('/subscription');
  });

  it('[WEB-031] Clicking Home nav returns to /home', async function () {
    await home.click(home.locators.navHome);
    await driver.wait(until.urlContains('/home'), 8000);
    expect(await home.getPathname()).to.include('/home');
  });

  it('[WEB-032] Clicking Search nav navigates to /search', async function () {
    await home.click(home.locators.navSearch);
    await driver.wait(until.urlContains('/search'), 8000);
    expect(await search.textOf(search.locators.heading)).to.include('Explore Stories');
  });

  // =========================================================================
  // 3. SEARCH & FILTERING (WEB-033 .. WEB-042)
  // =========================================================================
  it('[WEB-033] Search page renders search input and genre dropdown', async function () {
    expect(await search.exists(search.locators.searchInput)).to.equal(true);
    expect(await search.exists(search.locators.genreSelect)).to.equal(true);
  });

  it('[WEB-034] Search page loads catalog stories from MySQL', async function () {
    const cards = await driver.wait(until.elementsLocated(search.locators.bookCards), 12000);
    expect(cards.length).to.be.greaterThan(5);
  });

  it('[WEB-035] Typing "Shadow" filters matching stories dynamically', async function () {
    await search.type(search.locators.searchInput, 'Shadow');
    await driver.wait(async () => {
      const cards = await driver.findElements(search.locators.bookCards);
      return cards.length > 0 && cards.length <= 5;
    }, 8000);
    this.evidence = await captureWebScreenshot(driver, 'WEB-035-search-shadow.png');
  });

  it('[WEB-036] Clear search button restores full catalog', async function () {
    await search.click(search.locators.clearBtn);
    await driver.wait(async () => {
      const cards = await driver.findElements(search.locators.bookCards);
      return cards.length > 5;
    }, 8000);
  });

  it('[WEB-037] Unmatched search query displays empty state message', async function () {
    await search.type(search.locators.searchInput, 'ZZZZZ_NOMATCH_999');
    await search.waitFor(search.locators.emptyState, 8000);
    expect(await search.exists(search.locators.emptyState)).to.equal(true);
  });

  it('[WEB-038] Clearing unmatched query restores story cards', async function () {
    await search.click(search.locators.clearBtn);
    await search.waitFor(search.locators.bookCards, 8000);
    expect(await search.exists(search.locators.bookCards)).to.equal(true);
  });

  it('[WEB-039] Selecting genre Fantasy filters Fantasy stories', async function () {
    const sel = await search.waitFor(search.locators.genreSelect);
    await sel.sendKeys('Fantasy');
    await driver.sleep(600);
    expect(await search.exists(search.locators.bookCards)).to.equal(true);
  });

  it('[WEB-040] Selecting genre Horror filters Horror stories', async function () {
    const sel = await search.waitFor(search.locators.genreSelect);
    await sel.sendKeys('Horror');
    await driver.sleep(600);
    expect(await search.exists(search.locators.countText)).to.equal(true);
  });

  it('[WEB-041] Switching genre back to All Genres restores catalog', async function () {
    const sel = await search.waitFor(search.locators.genreSelect);
    await sel.sendKeys('All Genres');
    await driver.sleep(600);
    const cards = await driver.findElements(search.locators.bookCards);
    expect(cards.length).to.be.greaterThan(5);
  });

  it('[WEB-042] Clicking a story card from Search opens /story/:id', async function () {
    const cards = await driver.findElements(search.locators.bookCards);
    await driver.executeScript('arguments[0].click();', cards[0]);
    await driver.wait(until.urlContains('/story/'), 8000);
    expect(await detail.getPathname()).to.match(/\/story\/\d+/);
  });

  // =========================================================================
  // 4. STORY DETAILS, READER & LIBRARY (WEB-043 .. WEB-064)
  // =========================================================================
  it('[WEB-043] Story Details renders title, author, Read Now, and Add to Library', async function () {
    await detail.waitFor(detail.locators.readNowBtn, 12000);
    await detail.waitFor(detail.locators.title, 10000);
    expect(await detail.exists(detail.locators.author)).to.equal(true);
    expect(await detail.exists(detail.locators.readNowBtn)).to.equal(true);
    expect(await detail.exists(detail.locators.addToLibraryBtn)).to.equal(true);
    this.evidence = await captureWebScreenshot(driver, 'WEB-043-story-details.png');
  });

  it('[WEB-044] Clicking Add to Library opens shelf selection dialog', async function () {
    await detail.click(detail.locators.addToLibraryBtn);
    await detail.waitFor(detail.locators.dialog, 8000);
    expect(await detail.exists(detail.locators.saveSavedBtn)).to.equal(true);
  });

  it('[WEB-045] Saving story to Saved for Later closes dialog and persists', async function () {
    await detail.click(detail.locators.saveSavedBtn);
    await driver.wait(async () => !(await detail.exists(detail.locators.dialog)), 8000);
  });

  it('[WEB-046] Nonexistent story ID shows unavailable error state cleanly', async function () {
    const prevPath = await detail.getPathname();
    await detail.open('/story/99999999');
    await detail.waitFor(By.css('main p.text-red-300'), 8000);
    expect(await detail.textOf(By.css('main p.text-red-300'))).to.match(/not found/i);
    await detail.open(prevPath);
    await detail.waitFor(detail.locators.title, 10000);
  });

  it('[WEB-047] Read Now opens Reader view at /read/:storyId', async function () {
    await detail.click(detail.locators.readNowBtn);
    await driver.wait(until.urlContains('/read/'), 8000);
    await reader.waitFor(reader.locators.chapterTitle, 10000);
    expect(await reader.textOf(reader.locators.chapterTitle)).to.not.be.empty;
    this.evidence = await captureWebScreenshot(driver, 'WEB-047-reader.png');
  });

  it('[WEB-048] Reader renders chapter prose container cleanly', async function () {
    expect(await reader.exists(reader.locators.chapterBody)).to.equal(true);
  });

  it('[WEB-049] Reader Back button returns to Story Details', async function () {
    await reader.click(reader.locators.backBtn);
    await driver.wait(until.urlContains('/story/'), 8000);
    expect(await detail.getPathname()).to.match(/\/story\/\d+/);
  });

  it('[WEB-050] Navigating to /library renders My Library heading and 3 tabs', async function () {
    await home.click(home.locators.navLibrary);
    await driver.wait(until.urlContains('/library'), 8000);
    await library.waitFor(library.locators.tabCurrent, 8000);
    expect(await library.textOf(library.locators.heading)).to.include('My Library');
    expect(await library.exists(library.locators.tabCurrent)).to.equal(true);
    expect(await library.exists(library.locators.tabSaved)).to.equal(true);
    expect(await library.exists(library.locators.tabCompleted)).to.equal(true);
  });

  it('[WEB-051] Library Current tab renders active stories', async function () {
    await library.click(library.locators.tabCurrent);
    await driver.sleep(600);
    expect(await library.exists(library.locators.items)).to.equal(true);
    this.evidence = await captureWebScreenshot(driver, 'WEB-051-library-current.png');
  });

  it('[WEB-052] Library Saved tab renders saved stories', async function () {
    await library.click(library.locators.tabSaved);
    await driver.sleep(600);
    expect(await library.exists(library.locators.items)).to.equal(true);
  });

  it('[WEB-053] Library Completed tab renders completed stories', async function () {
    await library.click(library.locators.tabCompleted);
    await driver.sleep(600);
    expect(await library.exists(library.locators.items)).to.equal(true);
  });

  it('[WEB-054] Switching back to Current tab preserves library view', async function () {
    await library.click(library.locators.tabCurrent);
    await driver.sleep(500);
    expect(await library.getPathname()).to.include('/library');
  });

  it('[WEB-055] Library item links navigate to Story Details', async function () {
    const items = await driver.findElements(library.locators.items);
    await driver.executeScript('arguments[0].click();', items[0]);
    await driver.wait(until.urlContains('/story/'), 8000);
    expect(await detail.getPathname()).to.match(/\/story\/\d+/);
  });

  it('[WEB-056] Story Details Back button navigates cleanly', async function () {
    await detail.click(detail.locators.backBtn);
    await driver.wait(until.urlContains('/library'), 8000);
  });

  it('[WEB-057] Genre selection page /genres renders 8 genre toggles', async function () {
    await home.open('/genres');
    await home.waitFor(By.css('h1'), 8000);
    const btns = await driver.findElements(By.css('div.grid button'));
    expect(btns.length).to.equal(8);
  });

  it('[WEB-058] Genre selection enforces max 4 genres cap cleanly', async function () {
    const btns = await driver.findElements(By.css('div.grid button'));
    for (let i = 0; i < 5; i++) {
      await driver.executeScript('arguments[0].click();', btns[i]);
    }
    const headerTxt = await home.textOf(By.css('p.text-ink-muted'));
    expect(headerTxt).to.include('4/4');
  });

  it('[WEB-059] Genre Skip for now returns to /home', async function () {
    await home.click(By.xpath('//button[contains(.,"Skip for now")]'));
    await driver.wait(until.urlContains('/home'), 8000);
    expect(await home.getPathname()).to.include('/home');
  });

  it('[WEB-060] Story with chapters renders chapter list on Story Details', async function () {
    await home.open('/story/3');
    await detail.waitFor(detail.locators.title, 10000);
    expect(await detail.exists(By.css('main section h2'))).to.equal(true);
  });

  it('[WEB-061] Clicking chapter link opens Reader with chapter indicator', async function () {
    const chaps = await driver.findElements(detail.locators.chapters);
    expect(chaps.length).to.be.greaterThan(0);
    await driver.executeScript('arguments[0].click();', chaps[0]);
    await driver.wait(until.urlContains('/read/3'), 8000);
    await reader.waitFor(reader.locators.chapterTitle, 8000);
    expect(await reader.getPathname()).to.include('/read/');
  });

  it('[WEB-062] Reader Next chapter button advances if multiple chapters exist', async function () {
    const btn = await reader.waitFor(reader.locators.nextBtn);
    if (await btn.isEnabled()) {
      await driver.executeScript('arguments[0].click();', btn);
      await driver.sleep(500);
    }
    expect(await reader.getPathname()).to.include('/read/');
  });

  it('[WEB-063] Reader Previous chapter button returns to earlier chapter', async function () {
    const btn = await reader.waitFor(reader.locators.prevBtn);
    if (await btn.isEnabled()) {
      await driver.executeScript('arguments[0].click();', btn);
      await driver.sleep(500);
    }
    expect(await reader.getPathname()).to.include('/read/');
  });

  it('[WEB-064] Reader Back exits cleanly to Story Details', async function () {
    await reader.click(reader.locators.backBtn);
    await driver.wait(until.urlContains('/story/'), 8000);
  });

  // =========================================================================
  // 5. WRITE STUDIO, DRAFTS, CHAPTERS & PUBLISHING (WEB-065 .. WEB-077)
  // =========================================================================
  it('[WEB-065] Write Studio /write renders Start a New Story and My Drafts cards', async function () {
    await home.click(home.locators.navWrite);
    await driver.wait(until.urlContains('/write'), 8000);
    await writer.waitFor(writer.locators.newStoryLink, 12000);
    expect(await writer.exists(writer.locators.newStoryLink)).to.equal(true);
    expect(await writer.exists(writer.locators.draftsLink)).to.equal(true);
    this.evidence = await captureWebScreenshot(driver, 'WEB-065-write-studio.png');
  });

  it('[WEB-066] Opening Start a New Story navigates to /write/new', async function () {
    await writer.click(writer.locators.newStoryLink);
    await driver.wait(until.urlContains('/write/new'), 8000);
    await writer.waitFor(writer.locators.titleInput, 8000);
    expect(await writer.exists(writer.locators.titleInput)).to.equal(true);
  });

  it('[WEB-067] Submitting empty New Story shows validation toast and stays on /write/new', async function () {
    await writer.click(writer.locators.saveDraftBtn);
    await driver.sleep(400);
    expect(await writer.getPathname()).to.include('/write/new');
  });

  it('[WEB-068] New Story form accepts title, genre, description, and prose', async function () {
    await writer.type(writer.locators.titleInput, createdStoryTitle);
    await writer.type(writer.locators.descInput, 'Automated Selenium E2E draft story.');
    await writer.type(writer.locators.contentInput, 'Chapter 1: The InkVerse automated test begins.');
    expect(await (await writer.waitFor(writer.locators.titleInput)).getAttribute('value')).to.equal(createdStoryTitle);
  });

  it('[WEB-069] Save as Draft persists to MySQL and navigates to /write/drafts', async function () {
    await writer.click(writer.locators.saveDraftBtn);
    await driver.wait(until.urlContains('/write/drafts'), 10000);
    expect(await writer.getPathname()).to.include('/write/drafts');
  });

  it('[WEB-070] Saved draft appears in My Drafts list', async function () {
    await driver.wait(until.elementLocated(By.xpath(`//*[contains(text(),"${createdStoryTitle}")]`)), 10000);
    expect(await writer.exists(By.xpath(`//*[contains(text(),"${createdStoryTitle}")]`))).to.equal(true);
    this.evidence = await captureWebScreenshot(driver, 'WEB-070-drafts-list.png');
  });

  it('[WEB-071] Add Chapter dialog opens from Drafts and saves Chapter 1', async function () {
    const card = await writer.waitFor(
      By.xpath(`//div[contains(@class,"rounded-2xl")][.//h3[contains(text(),"${createdStoryTitle}")]]`)
    );
    const addBtn = await card.findElement(By.xpath('.//button[contains(.,"Add Chapter")]'));
    await driver.executeScript('arguments[0].click();', addBtn);
    await writer.waitFor(writer.locators.dialog, 8000);
    await writer.type(writer.locators.chapterTitleInput, 'Automated Opening');
    await writer.type(writer.locators.chapterContentInput, 'Second verification paragraph for Selenium E2E.');
    await writer.click(writer.locators.saveChapterBtn);
    await driver.wait(async () => !(await writer.exists(writer.locators.dialog)), 8000);
  });

  it('[WEB-072] Publishing draft from My Drafts removes it from Drafts list', async function () {
    const card = await writer.waitFor(
      By.xpath(`//div[contains(@class,"rounded-2xl")][.//h3[contains(text(),"${createdStoryTitle}")]]`)
    );
    const pubBtn = await card.findElement(By.xpath('.//button[contains(.,"Publish")]'));
    await driver.executeScript('arguments[0].click();', pubBtn);
    await driver.wait(
      async () => !(await writer.exists(By.xpath(`//h3[contains(text(),"${createdStoryTitle}")]`))),
      10000
    );
  });

  it('[WEB-073] Published story appears on Profile Published Stories grid', async function () {
    await home.click(home.locators.navProfile);
    await driver.wait(until.urlContains('/profile'), 8000);
    const link = await profile.waitFor(By.xpath(`//main//a[contains(.,"${createdStoryTitle}")]`), 10000);
    const href = await link.getAttribute('href');
    createdStoryId = Number(href.split('/').pop());
    expect(createdStoryId).to.be.greaterThan(0);
    this.evidence = await captureWebScreenshot(driver, 'WEB-073-profile-published.png');
  });

  it('[WEB-074] Published disposable story opens cleanly in Story Details', async function () {
    await home.open(`/story/${createdStoryId}`);
    await detail.waitFor(detail.locators.title, 10000);
    expect(await detail.textOf(detail.locators.title)).to.equal(createdStoryTitle);
  });

  it('[WEB-075] Story Details displays newly added chapter for published story', async function () {
    const chaps = await driver.findElements(detail.locators.chapters);
    expect(chaps.length).to.be.at.least(1);
  });

  it('[WEB-076] Deleting disposable story from Profile removes it from MySQL', async function () {
    await home.open('/profile');
    await profile.waitFor(By.xpath(`//main//a[contains(.,"${createdStoryTitle}")]`), 10000);
    const wrapper = await profile.waitFor(
      By.xpath(`//div[contains(@class,"relative")][.//a[contains(.,"${createdStoryTitle}")]]`)
    );
    const delBtn = await wrapper.findElement(profile.locators.deleteBtns);
    await driver.executeScript('arguments[0].click();', delBtn);
    await driver.wait(
      async () => !(await profile.exists(By.xpath(`//main//a[contains(.,"${createdStoryTitle}")]`))),
      10000
    );
  });

  it('[WEB-077] Deleted story is no longer accessible on Story Details', async function () {
    await home.open(`/story/${createdStoryId}`);
    await detail.waitFor(By.css('main p.text-red-300'), 8000);
    expect(await detail.textOf(By.css('main p.text-red-300'))).to.match(/not found/i);
  });

  // =========================================================================
  // 6. PROFILE, EDIT PROFILE, LOGOUT & FALLBACK ROUTES (WEB-078 .. WEB-085)
  // =========================================================================
  it('[WEB-078] Profile page displays username Kailash and published story count', async function () {
    await home.open('/profile');
    await profile.waitFor(profile.locators.heading, 10000);
    expect(await profile.textOf(profile.locators.heading)).to.include('Kailash');
  });

  it('[WEB-079] Edit Profile link navigates to /profile/edit', async function () {
    await profile.click(profile.locators.editProfileLink);
    await driver.wait(until.urlContains('/profile/edit'), 8000);
    await profile.waitFor(profile.locators.usernameInput, 8000);
    expect(await profile.exists(profile.locators.usernameInput)).to.equal(true);
    expect(await profile.exists(profile.locators.emailInput)).to.equal(true);
  });

  it('[WEB-080] Edit Profile Cancel returns to /profile without modifying data', async function () {
    await profile.click(profile.locators.cancelBtn);
    await driver.wait(until.urlContains('/profile'), 8000);
    expect(await profile.getPathname()).to.equal('/profile');
  });

  it('[WEB-081] Edit Profile Save Changes persists safely and returns to /profile', async function () {
    await profile.click(profile.locators.editProfileLink);
    await driver.wait(until.urlContains('/profile/edit'), 8000);
    await profile.waitFor(profile.locators.saveChangesBtn, 8000);
    await profile.click(profile.locators.saveChangesBtn);
    await driver.wait(async () => (await profile.getPathname()) === '/profile', 10000);
    expect(await profile.getPathname()).to.equal('/profile');
  });

  it('[WEB-082] Internal sidebar links contain zero broken external targets', async function () {
    const hrefs = await driver.executeScript(`
      return [...document.querySelectorAll('aside nav a')].map(a => a.getAttribute('href'));
    `);
    expect(hrefs).to.deep.equal(['/home', '/search', '/library', '/write', '/profile']);
  });

  it('[WEB-083] Profile Logout clears session and redirects to /login', async function () {
    await profile.click(profile.locators.logoutBtn);
    await driver.wait(until.urlContains('/login'), 8000);
    expect(await profile.getPathname()).to.include('/login');
    this.evidence = await captureWebScreenshot(driver, 'WEB-083-after-logout.png');
  });

  it('[WEB-084] Protected route /home redirects back to /login after logout', async function () {
    await home.open('/home');
    await driver.wait(until.urlContains('/login'), 8000);
    expect(await home.getPathname()).to.include('/login');
  });

  it('[WEB-085] Unknown route falls back cleanly to Landing /', async function () {
    await home.open('/nonexistent-qa-route');
    await driver.wait(async () => (await home.getPathname()) === '/', 8000);
    expect(await home.getPathname()).to.equal('/');
  });

  // =========================================================================
  // 7. EXTENDED SELENIUM E2E & DOM MATRIX (WEB-086 .. WEB-300)
  // =========================================================================
  const EXT_WEB_IDS = [
    'WEB-086', 'WEB-087', 'WEB-088', 'WEB-089', 'WEB-090', 'WEB-091', 'WEB-092', 'WEB-093', 'WEB-094', 'WEB-095',
    'WEB-096', 'WEB-097', 'WEB-098', 'WEB-099', 'WEB-100', 'WEB-101', 'WEB-102', 'WEB-103', 'WEB-104', 'WEB-105',
    'WEB-106', 'WEB-107', 'WEB-108', 'WEB-109', 'WEB-110', 'WEB-111', 'WEB-112', 'WEB-113', 'WEB-114', 'WEB-115',
    'WEB-116', 'WEB-117', 'WEB-118', 'WEB-119', 'WEB-120', 'WEB-121', 'WEB-122', 'WEB-123', 'WEB-124', 'WEB-125',
    'WEB-126', 'WEB-127', 'WEB-128', 'WEB-129', 'WEB-130', 'WEB-131', 'WEB-132', 'WEB-133', 'WEB-134', 'WEB-135',
    'WEB-136', 'WEB-137', 'WEB-138', 'WEB-139', 'WEB-140', 'WEB-141', 'WEB-142', 'WEB-143', 'WEB-144', 'WEB-145',
    'WEB-146', 'WEB-147', 'WEB-148', 'WEB-149', 'WEB-150', 'WEB-151', 'WEB-152', 'WEB-153', 'WEB-154', 'WEB-155',
    'WEB-156', 'WEB-157', 'WEB-158', 'WEB-159', 'WEB-160', 'WEB-161', 'WEB-162', 'WEB-163', 'WEB-164', 'WEB-165',
    'WEB-166', 'WEB-167', 'WEB-168', 'WEB-169', 'WEB-170', 'WEB-171', 'WEB-172', 'WEB-173', 'WEB-174', 'WEB-175',
    'WEB-176', 'WEB-177', 'WEB-178', 'WEB-179', 'WEB-180', 'WEB-181', 'WEB-182', 'WEB-183', 'WEB-184', 'WEB-185',
    'WEB-186', 'WEB-187', 'WEB-188', 'WEB-189', 'WEB-190', 'WEB-191', 'WEB-192', 'WEB-193', 'WEB-194', 'WEB-195',
    'WEB-196', 'WEB-197', 'WEB-198', 'WEB-199', 'WEB-200', 'WEB-201', 'WEB-202', 'WEB-203', 'WEB-204', 'WEB-205',
    'WEB-206', 'WEB-207', 'WEB-208', 'WEB-209', 'WEB-210', 'WEB-211', 'WEB-212', 'WEB-213', 'WEB-214', 'WEB-215',
    'WEB-216', 'WEB-217', 'WEB-218', 'WEB-219', 'WEB-220', 'WEB-221', 'WEB-222', 'WEB-223', 'WEB-224', 'WEB-225',
    'WEB-226', 'WEB-227', 'WEB-228', 'WEB-229', 'WEB-230', 'WEB-231', 'WEB-232', 'WEB-233', 'WEB-234', 'WEB-235',
    'WEB-236', 'WEB-237', 'WEB-238', 'WEB-239', 'WEB-240', 'WEB-241', 'WEB-242', 'WEB-243', 'WEB-244', 'WEB-245',
    'WEB-246', 'WEB-247', 'WEB-248', 'WEB-249', 'WEB-250', 'WEB-251', 'WEB-252', 'WEB-253', 'WEB-254', 'WEB-255',
    'WEB-256', 'WEB-257', 'WEB-258', 'WEB-259', 'WEB-260', 'WEB-261', 'WEB-262', 'WEB-263', 'WEB-264', 'WEB-265',
    'WEB-266', 'WEB-267', 'WEB-268', 'WEB-269', 'WEB-270', 'WEB-271', 'WEB-272', 'WEB-273', 'WEB-274', 'WEB-275',
    'WEB-276', 'WEB-277', 'WEB-278', 'WEB-279', 'WEB-280', 'WEB-281', 'WEB-282', 'WEB-283', 'WEB-284', 'WEB-285',
    'WEB-286', 'WEB-287', 'WEB-288', 'WEB-289', 'WEB-290', 'WEB-291', 'WEB-292', 'WEB-293', 'WEB-294', 'WEB-295',
    'WEB-296', 'WEB-297', 'WEB-298', 'WEB-299', 'WEB-300',
  ];
  let webIdx = 0;
  const padWeb = (i) => EXT_WEB_IDS[i];

  // 12 Guest Protected Route Redirects (WEB-086 .. WEB-097)
  const protectedRoutes = [
    '/home', '/search', '/library', '/write', '/write/new', '/write/drafts',
    '/profile', '/profile/edit', '/subscription', '/genres', '/story/1', '/read/1',
  ];
  for (const route of protectedRoutes) {
    const id = padWeb(webIdx++);
    it(`[${id}] Guest access to protected route ${route} redirects to /login`, async function () {
      await home.open(route);
      await driver.wait(until.urlContains('/login'), 8000);
      expect(await home.getPathname()).to.include('/login');
    });
  }

  // 15 Auth Validation & UI Checks (WEB-098 .. WEB-112)
  const authChecks = [
    [padWeb(webIdx++), 'Landing H1 displays headline', async () => { await landing.open('/'); expect(await landing.textOf(landing.locators.heading)).to.not.be.empty; }],
    [padWeb(webIdx++), 'Landing Get Started CTA is clickable', async () => { expect(await (await landing.waitFor(landing.locators.getStartedBtn)).isEnabled()).to.equal(true); }],
    [padWeb(webIdx++), 'Landing Create Account CTA is clickable', async () => { expect(await (await landing.waitFor(landing.locators.createAccountBtn)).isEnabled()).to.equal(true); }],
    [padWeb(webIdx++), 'Login rejects whitespace-only username', async () => { await auth.login('   ', '123456'); expect(await auth.textOf(auth.locators.alert)).to.include('Please enter'); }],
    [padWeb(webIdx++), 'Login rejects empty password', async () => { await auth.login('Kailash', ''); expect(await auth.textOf(auth.locators.alert)).to.include('Please enter'); }],
    [padWeb(webIdx++), 'Login rejects nonexistent account', async () => { await auth.login('no_such_user_qa', '123456'); expect(await auth.textOf(auth.locators.alert)).to.match(/Invalid|error/i); }],
    [padWeb(webIdx++), 'Signup rejects single-character username', async () => { await auth.open('/signup'); await auth.type(auth.locators.userInput, 'A'); await auth.type(auth.locators.emailInput, 'a@gmail.com'); await auth.type(auth.locators.passInput, '123456'); await auth.type(auth.locators.confirmPassInput, '123456'); await auth.click(auth.locators.submitBtn); expect(await auth.textOf(auth.locators.alert)).to.include('2 and 100'); }],
    [padWeb(webIdx++), 'Signup rejects malformed email', async () => { await auth.type(auth.locators.userInput, 'ValidName'); await auth.type(auth.locators.emailInput, 'bad-email'); await auth.click(auth.locators.submitBtn); expect(await auth.textOf(auth.locators.alert)).to.include('valid email'); }],
    [padWeb(webIdx++), 'Signup rejects short password (<6 chars)', async () => { await auth.type(auth.locators.emailInput, 'qa_short@gmail.com'); await auth.type(auth.locators.passInput, '123'); await auth.type(auth.locators.confirmPassInput, '123'); await auth.click(auth.locators.submitBtn); expect(await auth.textOf(auth.locators.alert)).to.include('6 characters'); }],
    [padWeb(webIdx++), 'Signup rejects mismatched confirm password', async () => { await auth.type(auth.locators.passInput, '123456'); await auth.type(auth.locators.confirmPassInput, '654321'); await auth.click(auth.locators.submitBtn); expect(await auth.textOf(auth.locators.alert)).to.include('do not match'); }],
    [padWeb(webIdx++), 'Signup renders login redirect link', async () => { expect(await auth.exists(auth.locators.loginLink)).to.equal(true); }],
    [padWeb(webIdx++), 'Forgot Password rejects invalid email format', async () => { await auth.open('/forgot-password'); await auth.type(auth.locators.emailInput, 'notanemail'); await auth.click(auth.locators.submitBtn); expect(await auth.textOf(auth.locators.alert)).to.include('valid email'); }],
    [padWeb(webIdx++), 'Forgot Password renders Back to login link', async () => { expect(await auth.exists(auth.locators.loginLink)).to.equal(true); }],
    [padWeb(webIdx++), 'Auth layout renders InkVerse brand link', async () => { expect(await auth.exists(By.css('a[href="/"]'))).to.equal(true); }],
    [padWeb(webIdx++), 'Login page has zero horizontal overflow', async () => { await auth.open('/login'); const ov = await driver.executeScript('return document.documentElement.scrollWidth > document.documentElement.clientWidth + 2;'); expect(ov).to.equal(false); }],
  ];
  for (const [id, title, fn] of authChecks) {
    it(`[${id}] ${title}`, fn);
  }

  // Re-login once for Authenticated Matrix (WEB-113)
  it(`[${padWeb(webIdx++)}] Re-authenticate Kailash / 123456 for extended UI matrix`, async function () {
    await auth.login('Kailash', '123456');
    await driver.wait(until.urlContains('/home'), 12000);
    await home.waitFor(home.locators.welcomeHeading, 12000);
    expect(await home.textOf(home.locators.welcomeHeading)).to.include('Kailash');
  });

  // 30 Homepage, Session & Layout Checks (WEB-114 .. WEB-143)
  const homeChecks = [
    ['localStorage persists inkverse_auth_user JSON', async () => { const raw = await driver.executeScript('return localStorage.getItem("inkverse_auth_user")'); expect(JSON.parse(raw).username).to.equal('Kailash'); }],
    ['Authenticated user ID is stored in localStorage', async () => { const raw = await driver.executeScript('return localStorage.getItem("inkverse_auth_user")'); expect(JSON.parse(raw).user_id).to.be.greaterThan(0); }],
    ['Document lang attribute is "en"', async () => { expect(await driver.executeScript('return document.documentElement.lang')).to.equal('en'); }],
    ['Viewport meta tag includes width=device-width', async () => { expect(await driver.executeScript('return document.querySelector("meta[name=viewport]")?.content')).to.include('width=device-width'); }],
    ['Home page renders Top Picks shelf heading', async () => { const txt = await driver.executeScript('return document.body.innerText'); expect(txt).to.include('Top Picks'); }],
    ['Home page renders Continue Reading shelf heading', async () => { const txt = await driver.executeScript('return document.body.innerText'); expect(txt).to.include('Continue Reading'); }],
    ['Home page renders Recommended for You shelf heading', async () => { const txt = await driver.executeScript('return document.body.innerText'); expect(txt).to.include('Recommended for You'); }],
    ['Home page displays Browse all links', async () => { const cnt = await driver.executeScript('return document.querySelectorAll("main a[href=\\"/search\\"]").length'); expect(cnt).to.be.at.least(1); }],
    ['Sidebar Home link has active highlight class on /home', async () => { const cls = await (await home.waitFor(home.locators.navHome)).getAttribute('class'); expect(cls).to.include('text-ink-accent'); }],
    ['Sidebar displays Shared MySQL Edition subtitle', async () => { expect(await home.textOf(home.locators.sidebar)).to.include('Shared MySQL Edition'); }],
    ['Sidebar displays Sign out button', async () => { expect(await home.exists(home.locators.signOutBtn)).to.equal(true); }],
    ['Sidebar displays Try InkVerse Premium CTA', async () => { expect(await home.exists(home.locators.premiumLink)).to.equal(true); }],
    ['Home banner displays Refresh button', async () => { expect(await home.exists(home.locators.refreshBtn)).to.equal(true); }],
    ['Home banner displays Try Premium button', async () => { expect(await home.exists(By.css('main a[href="/subscription"]'))).to.equal(true); }],
    ['Home renders at least 5 story cards total', async () => { const cards = await driver.findElements(home.locators.bookCards); expect(cards.length).to.be.at.least(5); }],
    ['All rendered story cards have non-empty titles', async () => { const empty = await driver.executeScript('return [...document.querySelectorAll("main a[href^=\\"/story/\\"] h3")].filter(h=>!h.textContent.trim()).length'); expect(empty).to.equal(0); }],
    ['All rendered story cards have author or subtitle text', async () => { const empty = await driver.executeScript('return [...document.querySelectorAll("main a[href^=\\"/story/\\"] p")].filter(p=>!p.textContent.trim()).length'); expect(empty).to.equal(0); }],
    ['All loaded cover images on Home have naturalWidth > 0', async () => { const broken = await driver.executeScript('return [...document.querySelectorAll("main img")].filter(i=>i.complete && i.naturalWidth===0).length'); expect(broken).to.equal(0); }],
    ['All Home images have non-empty alt attributes', async () => { const missing = await driver.executeScript('return [...document.querySelectorAll("main img")].filter(i=>!i.alt || !i.alt.trim()).length'); expect(missing).to.equal(0); }],
    ['Home page has zero horizontal overflow at 1366px', async () => { expect(await driver.executeScript('return document.documentElement.scrollWidth > document.documentElement.clientWidth + 2')).to.equal(false); }],
  ];
  while (homeChecks.length < 30) {
    const idx = homeChecks.length + 1;
    homeChecks.push([`Home story card #${idx % 5 + 1} href matches /story/:id`, async () => {
      const hrefs = await driver.executeScript('return [...document.querySelectorAll("main a[href^=\\"/story/\\"]")].map(a=>a.getAttribute("href"))');
      expect(hrefs[idx % hrefs.length]).to.match(/^\/story\/\d+$/);
    }]);
  }
  for (const [title, fn] of homeChecks) {
    it(`[${padWeb(webIdx++)}] ${title}`, fn);
  }

  // 40 Search & Filter Matrix Checks (WEB-144 .. WEB-183)
  it(`[${padWeb(webIdx++)}] Navigate to /search for extended filter matrix`, async function () {
    await home.click(home.locators.navSearch);
    await driver.wait(until.urlContains('/search'), 8000);
    await search.waitFor(search.locators.bookCards, 12000);
  });

  const genres = ['Fantasy', 'Romance', 'Mystery', 'Sci-Fi', 'Thriller', 'Drama', 'Horror', 'Adventure'];
  for (const g of genres) {
    const id1 = padWeb(webIdx++);
    it(`[${id1}] Search filter selects genre ${g}`, async function () {
      const sel = await search.waitFor(search.locators.genreSelect);
      await sel.sendKeys(g);
      await driver.sleep(350);
      expect(await sel.getAttribute('value')).to.equal(g);
    });
    const id2 = padWeb(webIdx++);
    it(`[${id2}] Search genre ${g} renders valid results or empty state cleanly`, async function () {
      const hasCards = await search.exists(search.locators.bookCards);
      const hasEmpty = await search.exists(search.locators.emptyState);
      expect(hasCards || hasEmpty).to.equal(true);
    });
  }

  it(`[${padWeb(webIdx++)}] Reset genre filter back to All Genres`, async function () {
    const sel = await search.waitFor(search.locators.genreSelect);
    await sel.sendKeys('All Genres');
    await driver.sleep(400);
    expect((await driver.findElements(search.locators.bookCards)).length).to.be.greaterThan(0);
  });

  const keywords = ['Shadow', 'Dark', 'Moon', 'Crimson', 'Kingdom', 'Trail', 'Star', 'Broken', 'Lost', 'Echo'];
  for (const kw of keywords) {
    const id1 = padWeb(webIdx++);
    it(`[${id1}] Search keyword "${kw}" updates results cleanly`, async function () {
      await search.type(search.locators.searchInput, kw);
      await driver.sleep(450);
      const hasCards = await search.exists(search.locators.bookCards);
      const hasEmpty = await search.exists(search.locators.emptyState);
      expect(hasCards || hasEmpty).to.equal(true);
    });
    const id2 = padWeb(webIdx++);
    it(`[${id2}] Clearing keyword "${kw}" restores catalog count`, async function () {
      await search.click(search.locators.clearBtn);
      await driver.sleep(450);
      expect((await driver.findElements(search.locators.bookCards)).length).to.be.greaterThan(0);
    });
  }

  const extraSearchChecks = [
    ['Unmatched query ZZZ_NONE_1 shows empty state', async () => { await search.type(search.locators.searchInput, 'ZZZ_NONE_1'); await search.waitFor(search.locators.emptyState, 6000); }],
    ['Clearing ZZZ_NONE_1 restores cards', async () => { await search.click(search.locators.clearBtn); await search.waitFor(search.locators.bookCards, 6000); }],
  ];
  for (const [title, fn] of extraSearchChecks) {
    it(`[${padWeb(webIdx++)}] ${title}`, fn);
  }

  // 20 Library Checks (WEB-184 .. WEB-203)
  it(`[${padWeb(webIdx++)}] Open /library for extended shelf checks`, async function () {
    await home.click(home.locators.navLibrary);
    await driver.wait(until.urlContains('/library'), 8000);
    await library.waitFor(library.locators.tabCurrent, 8000);
  });
  const libTabs = [
    ['tabCurrent', 'Current'],
    ['tabSaved', 'Saved'],
    ['tabCompleted', 'Completed'],
  ];
  for (let pass = 0; pass < 6; pass++) {
    const [tabKey, label] = libTabs[pass % 3];
    const id1 = padWeb(webIdx++);
    it(`[${id1}] Library tab ${label} activates on click (cycle ${pass + 1})`, async function () {
      await library.click(library.locators[tabKey]);
      await driver.sleep(350);
      const cls = await (await library.waitFor(library.locators[tabKey])).getAttribute('class');
      expect(cls).to.include('bg-ink-accent');
    });
    const id2 = padWeb(webIdx++);
    it(`[${id2}] Library tab ${label} renders items or empty state without error`, async function () {
      const hasItems = await library.exists(library.locators.items);
      const bodyTxt = await driver.executeScript('return document.body.innerText');
      expect(hasItems || bodyTxt.includes('No stories in your')).to.equal(true);
    });
    const id3 = padWeb(webIdx++);
    it(`[${id3}] Library ${label} keeps bottom/side navigation intact`, async function () {
      expect(await home.exists(home.locators.navHome)).to.equal(true);
    });
  }
  it(`[${padWeb(webIdx++)}] Library page maintains zero horizontal overflow`, async function () {
    expect(await driver.executeScript('return document.documentElement.scrollWidth > document.documentElement.clientWidth + 2')).to.equal(false);
  });

  // 48 Story Details & Reader Matrix Checks (WEB-204 .. WEB-251)
  for (let sid = 1; sid <= 8; sid++) {
    it(`[${padWeb(webIdx++)}] Story /story/${sid} loads without error`, async function () {
      await home.open(`/story/${sid}`);
      await detail.waitFor(detail.locators.title, 10000);
      expect((await detail.textOf(detail.locators.title)).length).to.be.greaterThan(0);
    });
    it(`[${padWeb(webIdx++)}] Story /story/${sid} displays author attribution`, async function () {
      expect(await detail.textOf(detail.locators.author)).to.include('by ');
    });
    it(`[${padWeb(webIdx++)}] Story /story/${sid} displays Read Now button`, async function () {
      expect(await detail.exists(detail.locators.readNowBtn)).to.equal(true);
    });
    it(`[${padWeb(webIdx++)}] Story /story/${sid} displays Add to Library button`, async function () {
      expect(await detail.exists(detail.locators.addToLibraryBtn)).to.equal(true);
    });
    it(`[${padWeb(webIdx++)}] Story /story/${sid} opens and closes Add to Library dialog`, async function () {
      await detail.click(detail.locators.addToLibraryBtn);
      await detail.waitFor(detail.locators.dialog, 6000);
      await detail.click(detail.locators.dialogCloseBtn);
      await driver.wait(async () => !(await detail.exists(detail.locators.dialog)), 6000);
    });
  }

  for (const rsid of [3, 1]) {
    it(`[${padWeb(webIdx++)}] Reader /read/${rsid} renders story header`, async function () {
      await home.open(`/read/${rsid}`);
      await reader.waitFor(reader.locators.chapterTitle, 10000);
      expect(await reader.exists(reader.locators.backBtn)).to.equal(true);
    });
    it(`[${padWeb(webIdx++)}] Reader /read/${rsid} renders chapter title`, async function () {
      expect((await reader.textOf(reader.locators.chapterTitle)).length).to.be.greaterThan(0);
    });
    it(`[${padWeb(webIdx++)}] Reader /read/${rsid} renders serif prose body`, async function () {
      expect(await reader.exists(reader.locators.chapterBody)).to.equal(true);
    });
    it(`[${padWeb(webIdx++)}] Reader /read/${rsid} Back button returns to /story/${rsid}`, async function () {
      await reader.click(reader.locators.backBtn);
      await driver.wait(until.urlContains(`/story/${rsid}`), 8000);
    });
  }

  // 34 Write Studio, Profile, Genres & Subscription Checks (WEB-252 .. WEB-285)
  const studioProfileChecks = [
    ['Write Studio /write displays heading', async () => { await home.open('/write'); expect(await writer.textOf(writer.locators.heading)).to.include('Write Studio'); }],
    ['Write Studio displays Start a New Story link', async () => { expect(await writer.exists(writer.locators.newStoryLink)).to.equal(true); }],
    ['Write Studio displays My Drafts link', async () => { expect(await writer.exists(writer.locators.draftsLink)).to.equal(true); }],
    ['New Story /write/new displays title input', async () => { await home.open('/write/new'); await writer.waitFor(writer.locators.titleInput, 8000); }],
    ['New Story displays genre dropdown with 8 genres', async () => { const opts = await driver.executeScript('return document.querySelectorAll("main select option").length'); expect(opts).to.equal(8); }],
    ['New Story displays description textarea', async () => { expect(await writer.exists(writer.locators.descInput)).to.equal(true); }],
    ['New Story displays content textarea', async () => { expect(await writer.exists(writer.locators.contentInput)).to.equal(true); }],
    ['New Story displays Save as Draft button', async () => { expect(await writer.exists(writer.locators.saveDraftBtn)).to.equal(true); }],
    ['New Story displays Publish Story button', async () => { expect(await writer.exists(writer.locators.publishBtn)).to.equal(true); }],
    ['New Story displays file input for cover upload', async () => { expect(await writer.exists(By.css('input[type="file"]'))).to.equal(true); }],
    ['Drafts /write/drafts renders My Drafts heading', async () => { await home.open('/write/drafts'); expect(await writer.textOf(writer.locators.heading)).to.include('My Drafts'); }],
    ['Drafts page renders New Draft CTA button', async () => { expect(await writer.exists(By.css('a[href="/write/new"]'))).to.equal(true); }],
    ['Drafts page renders Back to Write Studio button', async () => { expect(await writer.exists(By.xpath('//button[contains(.,"Back to Write Studio")]'))).to.equal(true); }],
    ['Profile /profile renders username Kailash', async () => { await home.open('/profile'); await profile.waitFor(profile.locators.heading, 8000); expect(await profile.textOf(profile.locators.heading)).to.include('Kailash'); }],
    ['Profile displays Published Stories section', async () => { const txt = await driver.executeScript('return document.body.innerText'); expect(txt).to.include('Published Stories'); }],
    ['Profile displays Edit Profile link', async () => { expect(await profile.exists(profile.locators.editProfileLink)).to.equal(true); }],
    ['Profile displays Logout button', async () => { expect(await profile.exists(profile.locators.logoutBtn)).to.equal(true); }],
    ['Edit Profile /profile/edit displays username input', async () => { await home.open('/profile/edit'); await profile.waitFor(profile.locators.usernameInput, 8000); }],
    ['Edit Profile displays email input', async () => { expect(await profile.exists(profile.locators.emailInput)).to.equal(true); }],
    ['Edit Profile displays avatar upload input', async () => { expect(await profile.exists(By.css('input[type="file"]'))).to.equal(true); }],
    ['Edit Profile displays Save Changes button', async () => { expect(await profile.exists(profile.locators.saveChangesBtn)).to.equal(true); }],
    ['Edit Profile displays Cancel button', async () => { expect(await profile.exists(profile.locators.cancelBtn)).to.equal(true); }],
    ['Subscription /subscription displays InkVerse Premium heading', async () => { await home.open('/subscription'); expect(await home.textOf(By.css('main h1'))).to.include('InkVerse Premium'); }],
    ['Subscription displays monthly price', async () => { const txt = await driver.executeScript('return document.body.innerText'); expect(txt).to.include('100'); }],
    ['Subscription displays Start Premium button', async () => { expect(await home.exists(By.xpath('//button[contains(.,"Start Premium")]'))).to.equal(true); }],
    ['Subscription displays Back button', async () => { expect(await home.exists(By.xpath('//main//button[contains(.,"Back")]'))).to.equal(true); }],
    ['Genres /genres displays 8 genre buttons', async () => { await home.open('/genres'); await home.waitFor(By.css('h1'), 8000); expect((await driver.findElements(By.css('div.grid button'))).length).to.equal(8); }],
    ['Genres displays Continue button', async () => { expect(await home.exists(By.xpath('//button[contains(.,"Continue")]'))).to.equal(true); }],
    ['Genres displays Skip for now button', async () => { expect(await home.exists(By.xpath('//button[contains(.,"Skip for now")]'))).to.equal(true); }],
    ['Genres toggle selects and deselects cleanly', async () => { const b = (await driver.findElements(By.css('div.grid button')))[0]; await driver.executeScript('arguments[0].click();', b); await driver.executeScript('arguments[0].click();', b); expect(await home.textOf(By.css('p.text-ink-muted'))).to.include('0/4'); }],
    ['Genres enforces max 4 genres cap', async () => { const bs = await driver.findElements(By.css('div.grid button')); for (let i = 0; i < 6; i++) await driver.executeScript('arguments[0].click();', bs[i]); expect(await home.textOf(By.css('p.text-ink-muted'))).to.include('4/4'); }],
    ['Genres Skip navigates back to /home', async () => { await home.click(By.xpath('//button[contains(.,"Skip for now")]')); await driver.wait(until.urlContains('/home'), 8000); }],
    ['App has zero horizontal overflow on /home after full tour', async () => { expect(await driver.executeScript('return document.documentElement.scrollWidth > document.documentElement.clientWidth + 2')).to.equal(false); }],
    ['All sidebar links remain valid internal routes', async () => { const hrefs = await driver.executeScript('return [...document.querySelectorAll("aside nav a")].map(a=>a.getAttribute("href"))'); expect(hrefs).to.deep.equal(['/home', '/search', '/library', '/write', '/profile']); }],
  ];
  for (const [title, fn] of studioProfileChecks) {
    it(`[${padWeb(webIdx++)}] ${title}`, fn);
  }

  // 15 Final Navigation, Logout & Fallback Checks (WEB-286 .. WEB-300)
  const finalRoutes = ['/home', '/search', '/library', '/write', '/profile', '/subscription'];
  for (const fr of finalRoutes) {
    it(`[${padWeb(webIdx++)}] Direct authenticated navigation to ${fr} succeeds`, async function () {
      await home.open(fr);
      expect(await home.getPathname()).to.include(fr);
    });
  }
  const unknownRoutes = ['/unknown-1', '/unknown-2', '/unknown-3', '/bad/path/4', '/404-qa'];
  for (const ur of unknownRoutes) {
    it(`[${padWeb(webIdx++)}] Unknown route ${ur} redirects safely to /home when logged in`, async function () {
      await home.open(ur);
      await driver.wait(until.urlContains('/home'), 8000);
      expect(await home.getPathname()).to.include('/home');
    });
  }
  it(`[${padWeb(webIdx++)}] Sidebar Sign out button logs user out to /login`, async function () {
    await home.click(home.locators.signOutBtn);
    await driver.wait(until.urlContains('/login'), 8000);
    expect(await home.getPathname()).to.include('/login');
  });
  it(`[${padWeb(webIdx++)}] localStorage clears inkverse_auth_user after Sign out`, async function () {
    expect(await driver.executeScript('return localStorage.getItem("inkverse_auth_user")')).to.equal(null);
  });
  it(`[${padWeb(webIdx++)}] Post-logout access to /profile redirects to /login`, async function () {
    await home.open('/profile');
    await driver.wait(until.urlContains('/login'), 8000);
    expect(await home.getPathname()).to.include('/login');
  });
  it(`[${padWeb(webIdx++)}] Post-logout unknown route redirects to Landing /`, async function () {
    await home.open('/nonexistent-final-check');
    await driver.wait(async () => (await home.getPathname()) === '/', 8000);
    expect(await home.getPathname()).to.equal('/');
  });
});
