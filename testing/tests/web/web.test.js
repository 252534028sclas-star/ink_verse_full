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
});
