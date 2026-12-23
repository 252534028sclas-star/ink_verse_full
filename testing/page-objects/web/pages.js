'use strict';

const { By, until } = require('selenium-webdriver');
const { BasePage } = require('./BasePage');

class LandingPage extends BasePage {
  get locators() {
    return {
      heading: By.css('h1'),
      getStartedBtn: By.xpath('//a[@href="/login"]//button[contains(.,"Get Started")]'),
      createAccountBtn: By.xpath('//a[@href="/signup"]//button[contains(.,"Create Account")]'),
      headerLoginLink: By.css('header a[href="/login"]'),
      headerSignupLink: By.css('header a[href="/signup"]'),
      footer: By.css('footer'),
    };
  }
}

class AuthPage extends BasePage {
  get locators() {
    return {
      userInput: By.css('input[name="username"]'),
      emailInput: By.css('input[name="email"], input[type="email"]'),
      passInput: By.css('input[name="password"]'),
      confirmPassInput: By.css('input[name="confirmPassword"]'),
      passToggleBtn: By.css('button[aria-label*="password" i]'),
      submitBtn: By.css('button[type="submit"]'),
      alert: By.css('form div.text-red-300, div.text-red-300'),
      infoBox: By.xpath('//form/preceding-sibling::div[contains(@class,"text-ink-accent")] | //div[contains(@class,"rounded-xl") and contains(@class,"text-ink-accent")]'),
      heading: By.css('h1'),
      forgotLink: By.css('a[href="/forgot-password"]'),
      signupLink: By.css('a[href="/signup"]'),
      loginLink: By.css('a[href="/login"]'),
    };
  }

  async login(username, password) {
    await this.open('/login');
    await this.type(this.locators.userInput, username);
    await this.type(this.locators.passInput, password);
    await this.click(this.locators.submitBtn);
  }
}

class HomePage extends BasePage {
  get locators() {
    return {
      sidebar: By.css('aside'),
      mobileBottomNav: By.css('nav.md\\:hidden'),
      navHome: By.css('aside a[href="/home"]'),
      navSearch: By.css('aside a[href="/search"]'),
      navLibrary: By.css('aside a[href="/library"]'),
      navWrite: By.css('aside a[href="/write"]'),
      navProfile: By.css('aside a[href="/profile"]'),
      premiumLink: By.css('aside a[href="/subscription"]'),
      signOutBtn: By.css('aside button[title="Sign out"]'),
      welcomeHeading: By.css('main h1'),
      refreshBtn: By.xpath('//button[contains(.,"Refresh")]'),
      bookCards: By.css('main a[href^="/story/"]'),
      shelves: By.css('main section h2'),
    };
  }

  async openHome() {
    await this.open('/home');
    await this.waitFor(this.locators.welcomeHeading, 12000);
  }

  async clickFirstStoryCard() {
    const cards = await this.driver.wait(until.elementsLocated(this.locators.bookCards), 12000);
    await this.driver.executeScript('arguments[0].scrollIntoView({block:"center"});', cards[0]);
    await cards[0].click();
  }
}

class SearchPage extends BasePage {
  get locators() {
    return {
      heading: By.css('main h1'),
      searchInput: By.css('main input[type="text"]'),
      clearBtn: By.css('button[aria-label="Clear search"]'),
      genreSelect: By.css('select[aria-label="Filter by genre"]'),
      bookCards: By.css('main a[href^="/story/"]'),
      emptyState: By.xpath('//*[contains(text(),"No stories matched your filter")]'),
      countText: By.xpath('//p[contains(text(),"Showing ")]'),
    };
  }

  async openSearch() {
    await this.open('/search');
    await this.waitFor(this.locators.searchInput, 12000);
  }
}

class StoryDetailPage extends BasePage {
  get locators() {
    return {
      backBtn: By.xpath('//main//button[contains(.,"Back")]'),
      title: By.css('main h1'),
      author: By.css('main p.text-ink-accent'),
      readNowBtn: By.xpath('//a[starts-with(@href,"/read/")]//button'),
      addToLibraryBtn: By.xpath('//button[contains(.,"Add to Library")]'),
      chapters: By.css('main section a[href^="/read/"]'),
      dialog: By.css('[role="dialog"]'),
      saveCurrentBtn: By.xpath('//*[@role="dialog"]//button[contains(.,"Currently Reading")]'),
      saveSavedBtn: By.xpath('//*[@role="dialog"]//button[contains(.,"Saved for Later")]'),
      saveCompletedBtn: By.xpath('//*[@role="dialog"]//button[contains(.,"Completed")]'),
      dialogCloseBtn: By.css('[role="dialog"] button[aria-label="Close dialog"]'),
    };
  }
}

class ReaderPage extends BasePage {
  get locators() {
    return {
      backBtn: By.xpath('//main//button[contains(.,"Back")]'),
      chapterTitle: By.css('article h1'),
      chapterBody: By.css('article div.font-serif'),
      prevBtn: By.xpath('//button[contains(.,"Previous")]'),
      nextBtn: By.xpath('//button[contains(.,"Next")]'),
    };
  }
}

class LibraryPage extends BasePage {
  get locators() {
    return {
      heading: By.css('main h1'),
      tabCurrent: By.xpath('//main//button[normalize-space()="Current"]'),
      tabSaved: By.xpath('//main//button[normalize-space()="Saved"]'),
      tabCompleted: By.xpath('//main//button[normalize-space()="Completed"]'),
      items: By.css('main a[href^="/story/"]'),
      removeBtns: By.css('button[title="Remove from library"]'),
    };
  }
}

class WritePage extends BasePage {
  get locators() {
    return {
      heading: By.css('main h1'),
      newStoryLink: By.css('a[href="/write/new"]'),
      draftsLink: By.css('a[href="/write/drafts"]'),
      titleInput: By.css('input[placeholder*="captivating title"]'),
      genreSelect: By.css('main select'),
      descInput: By.css('textarea[placeholder*="brief hook"]'),
      contentInput: By.css('textarea[placeholder*="Once upon a time"]'),
      saveDraftBtn: By.xpath('//button[contains(.,"Save as Draft")]'),
      publishBtn: By.xpath('//button[contains(.,"Publish Story")]'),
      draftPublishBtns: By.xpath('//button[contains(.,"Publish")]'),
      addChapterBtns: By.xpath('//button[contains(.,"Add Chapter")]'),
      dialog: By.css('[role="dialog"]'),
      chapterNumInput: By.css('[role="dialog"] input[type="number"]'),
      chapterTitleInput: By.css('[role="dialog"] input[placeholder*="Into the Mist"]'),
      chapterContentInput: By.css('[role="dialog"] textarea'),
      saveChapterBtn: By.xpath('//*[@role="dialog"]//button[contains(.,"Save Chapter")]'),
    };
  }
}

class ProfilePage extends BasePage {
  get locators() {
    return {
      heading: By.css('main h1'),
      editProfileLink: By.css('a[href="/profile/edit"]'),
      logoutBtn: By.xpath('//main//button[contains(.,"Logout")]'),
      publishedCards: By.css('main a[href^="/story/"]'),
      deleteBtns: By.css('button[title="Delete story"]'),
      usernameInput: By.xpath('//form//label[contains(.,"Username")]/following::input[1]'),
      emailInput: By.css('form input[type="email"]'),
      saveChangesBtn: By.xpath('//form//button[contains(.,"Save Changes")]'),
      cancelBtn: By.xpath('//form//button[contains(.,"Cancel")]'),
    };
  }
}

module.exports = {
  LandingPage,
  AuthPage,
  HomePage,
  SearchPage,
  StoryDetailPage,
  ReaderPage,
  LibraryPage,
  WritePage,
  ProfilePage,
};
