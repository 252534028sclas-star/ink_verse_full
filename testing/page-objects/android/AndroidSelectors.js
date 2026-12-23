'use strict';

/**
 * Android Page Object Model using REAL resource IDs extracted from
 * C:\Users\charu\AndroidStudioProjects\inkverse\app\src\main\res\layout\*.xml
 * Package: com.example.inkverse
 */
const PKG = process.env.ANDROID_PACKAGE || 'com.example.inkverse';
const rid = (id) => `id=${PKG}:id/${id}`;

class AndroidSelectors {
  static MainActivity = {
    logo: rid('logo'),
    getStartedBtn: rid('getStartedBtn'),
  };

  static LoginActivity = {
    loginCard: rid('loginCard'),
    backBtn: rid('backBtn'),
    username: rid('username'),
    password: rid('password'),
    showHide: rid('showHide'),
    loginBtn: rid('loginBtn'),
    forgot: rid('forgot'),
    signUpRedirect: rid('signUpRedirect'),
  };

  static SignupActivity = {
    signupCard: rid('signupCard'),
    backBtn: rid('backBtn'),
    usernameInput: rid('usernameInput'),
    emailInput: rid('emailInput'),
    passwordInput: rid('passwordInput'),
    passwordToggle: rid('passwordToggle'),
    confirmPasswordInput: rid('confirmPasswordInput'),
    confirmPasswordToggle: rid('confirmPasswordToggle'),
    signupBtn: rid('signupBtn'),
  };

  static ForgotPasswordActivity = {
    backBtn: rid('backBtn'),
    email: rid('email'),
    newPassword: rid('newPassword'),
    showHide: rid('showHide'),
    resetBtn: rid('resetBtn'),
  };

  static GenreSelectionActivity = {
    backBtn: rid('backBtn'),
    title: rid('title'),
    subTitle: rid('subTitle'),
    genreGrid: rid('genreGrid'),
    continueBtn: rid('continueBtn'),
  };

  static HomepageActivity = {
    tryPremiumButton: rid('tryPremiumButton'),
    topPicksRecycler: rid('topPicksRecycler'),
    continueReadingRecycler: rid('continueReadingRecycler'),
    recommendedRecycler: rid('recommendedRecycler'),
    bottomNav: rid('bottomNav'),
    navHome: rid('navHome'),
    navSearch: rid('navSearch'),
    navLibrary: rid('navLibrary'),
    navWrite: rid('navWrite'),
    navProfile: rid('navProfile'),
  };

  static SearchActivity = {
    searchInput: rid('searchInput'),
    genreSpinner: rid('genreSpinner'),
    searchRecycler: rid('searchRecycler'),
    bottomNav: rid('bottomNav'),
  };

  static LibraryActivity = {
    tabCurrent: rid('tabCurrent'),
    tabSaved: rid('tabSaved'),
    tabCompleted: rid('tabCompleted'),
    recyclerCurrent: rid('recyclerCurrent'),
    recyclerSaved: rid('recyclerSaved'),
    recyclerCompleted: rid('recyclerCompleted'),
  };

  static BookDetailsActivity = {
    backBtn: rid('backBtn'),
    bookCover: rid('bookCover'),
    bookTitle: rid('bookTitle'),
    bookAuthor: rid('bookAuthor'),
    rating: rid('rating'),
    reads: rid('reads'),
    bookDescription: rid('bookDescription'),
    readButton: rid('readButton'),
    addToLibraryBtn: rid('addToLibraryBtn'),
  };

  static ReadActivity = {
    backBtn: rid('backBtn'),
    chapterTitle: rid('chapterTitle'),
    chapterContent: rid('chapterContent'),
    prevBtn: rid('prevBtn'),
    nextBtn: rid('nextBtn'),
  };

  static WriteActivity = {
    writeTitle: rid('writeTitle'),
    btnNewStory: rid('btnNewStory'),
    btnMyDrafts: rid('btnMyDrafts'),
    draftsList: rid('draftsList'),
  };

  static NewStoryActivity = {
    backBtn: rid('backBtn'),
    imageUploadLayout: rid('imageUploadLayout'),
    storyTitle: rid('storyTitle'),
    genreSpinner: rid('genreSpinner'),
    storyDescription: rid('storyDescription'),
    storyContent: rid('storyContent'),
    saveStoryBtn: rid('saveStoryBtn'),
  };

  static EditStoryActivity = {
    backBtn: rid('backBtn'),
    storyTitleHeader: rid('storyTitleHeader'),
    chapterTitle: rid('chapterTitle'),
    coverImageView: rid('coverImageView'),
    selectCoverBtn: rid('selectCoverBtn'),
    storyContent: rid('storyContent'),
    publishBtn: rid('publishBtn'),
  };

  static ProfileActivity = {
    profileImage: rid('profileImage'),
    username: rid('username'),
    storiesRecyclerView: rid('storiesRecyclerView'),
    emptyStoriesText: rid('emptyStoriesText'),
    editProfileBtn: rid('editProfileBtn'),
    logoutBtn: rid('logoutBtn'),
  };

  static EditProfileActivity = {
    backBtn: rid('backBtn'),
    changeProfilePic: rid('changeProfilePic'),
    username: rid('username'),
    email: rid('email'),
    saveBtn: rid('saveBtn'),
    cancelBtn: rid('cancelBtn'),
  };

  static SubscriptionActivity = {
    backButton: rid('backButton'),
    startPremiumButton: rid('startPremiumButton'),
  };
}

module.exports = { AndroidSelectors, PKG };
