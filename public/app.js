(() => {
  'use strict';

  const state = {
    user: null,
    userGenres: [],
    allGenres: [],
    token: localStorage.getItem('inkverse_token') || '',
    covers: null,
    readerPrefs: JSON.parse(localStorage.getItem('inkverse_reader_prefs') || '{"theme":"dark","font":"serif","size":18}'),
    discoverState: { q: '', genre: 'All', sort: 'popular' },
    latestPage: 1,
    cleanupReader: null,
  };

  const ICONS = {
    eye: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>`,
    heart: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 000-7.8z"/></svg>`,
    heartFill: `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 000-7.8z"/></svg>`,
    bookmark: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/></svg>`,
    bookOpen: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M2 4h6a4 4 0 014 4v12a3 3 0 00-3-3H2z"/><path d="M22 4h-6a4 4 0 00-4 4v12a3 3 0 013-3h7z"/></svg>`,
    sparkle: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2z"/></svg>`,
    close: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>`,
    back: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>`,
    upload: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>`,
    settings: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.2.6.8 1 1.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>`,
  };

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatNum(n) {
    const num = Number(n || 0);
    if (num >= 1000) return `${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`;
    return String(num);
  }

  function formatDate(d) {
    if (!d) return '';
    const dt = new Date(d.replace(' ', 'T') + (d.includes('Z') ? '' : 'Z'));
    if (Number.isNaN(dt.getTime())) return d;
    return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function toast(message, type = 'info') {
    const root = document.getElementById('toastRoot');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  async function api(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (state.token) headers['Authorization'] = `Bearer ${state.token}`;
    if (options.json !== undefined) {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(options.json);
      delete options.json;
    }
    const res = await fetch(path, { ...options, headers });
    let data = {};
    try {
      data = await res.json();
    } catch {
      data = { success: false, message: 'Unexpected server response' };
    }
    if (!res.ok && data.success !== false) {
      data.success = false;
    }
    return { status: res.status, ok: res.ok, data };
  }

  function renderAvatar(user, sizeClass = '') {
    if (user && user.profile_image_url) {
      return `<img class="avatar ${sizeClass}" src="${esc(user.profile_image_url)}" alt="${esc(user.username)}" />`;
    }
    const initial = user && user.username ? user.username.trim().charAt(0).toUpperCase() : 'I';
    return `<span class="avatar ${sizeClass}" aria-hidden="true">${esc(initial)}</span>`;
  }

  function updateChrome(activeNav = '') {
    document.querySelectorAll('[data-nav]').forEach((el) => {
      el.classList.toggle('active', el.getAttribute('data-nav') === activeNav);
    });

    const userBox = document.getElementById('sidebarUserBox');
    const topActions = document.getElementById('topbarActions');

    if (state.user) {
      userBox.innerHTML = `
        <a href="#/profile" class="sidebar-user">
          ${renderAvatar(state.user)}
          <div class="sidebar-user-meta">
            <div class="sidebar-user-name">${esc(state.user.username)}</div>
            <div class="sidebar-user-email">${esc(state.user.email)}</div>
          </div>
        </a>
      `;
      topActions.innerHTML = `
        <a href="#/write" class="btn btn-primary btn-sm">
          <span>+ Write Story</span>
        </a>
        <a href="#/profile" title="${esc(state.user.username)}">
          ${renderAvatar(state.user, 'sm')}
        </a>
      `;
    } else {
      userBox.innerHTML = `
        <div class="flex gap-2" style="flex-direction:column">
          <a href="#/login" class="btn btn-secondary btn-sm w-full">Sign In</a>
          <a href="#/signup" class="btn btn-primary btn-sm w-full">Create Account</a>
        </div>
      `;
      topActions.innerHTML = `
        <a href="#/login" class="btn btn-ghost btn-sm">Sign In</a>
        <a href="#/signup" class="btn btn-primary btn-sm">Join Inkverse</a>
      `;
    }
  }

  function openModal(html, { wide = false } = {}) {
    const root = document.getElementById('modalRoot');
    root.innerHTML = `<div class="modal-box ${wide ? 'wide' : ''}">${html}</div>`;
    root.classList.remove('hidden');
    root.onclick = (e) => {
      if (e.target === root) closeModal();
    };
  }

  function closeModal() {
    const root = document.getElementById('modalRoot');
    root.classList.add('hidden');
    root.innerHTML = '';
  }

  function bookCardHtml(story, { rank = null } = {}) {
    const genreName = (story.genres && story.genres[0] && story.genres[0].name) || story.genre || '';
    const cover = story.cover_url || `/${story.cover_image || 'uploads/covers/default_cover1.jpg'}`;
    return `
      <a class="book-card" href="#/story/${story.id}">
        <div class="book-cover-wrap">
          <img src="${esc(cover)}" alt="${esc(story.title)}" loading="lazy" />
          ${rank ? `<span class="book-rank">#${rank}</span>` : ''}
          ${genreName ? `<span class="book-genre-pill">${esc(genreName)}</span>` : ''}
        </div>
        <h3 class="book-title">${esc(story.title)}</h3>
        <div class="book-author">by ${esc(story.author || 'Anonymous')}</div>
        <div class="book-stats">
          <span>${ICONS.eye} ${formatNum(story.reads)}</span>
          <span>${ICONS.heart} ${formatNum(story.likes)}</span>
        </div>
      </a>
    `;
  }

  function requireAuth(message = 'Please sign in to access this feature.') {
    if (!state.user) {
      toast(message, 'info');
      location.hash = '#/login';
      return false;
    }
    return true;
  }

  // ---------- GENRE PREFERENCES MODAL ----------
  function openGenreModal(onSaved) {
    if (!requireAuth('Sign in to customize your reading genres.')) return;
    const selected = new Set(state.userGenres.map((g) => g.id));

    const draw = () => {
      openModal(`
        <div class="modal-header">
          <div>
            <h2 class="modal-title">Choose Your Genres</h2>
            <p class="muted" style="margin:4px 0 0;font-size:0.86rem;">Select up to <strong>4 favorite genres</strong> to power your personalized recommendations.</p>
          </div>
          <button class="btn btn-ghost btn-icon" id="modalCloseBtn" aria-label="Close">${ICONS.close}</button>
        </div>
        <div class="chip-row mb-4" id="genreModalChips">
          ${state.allGenres.map((g) => `
            <button type="button" class="chip ${selected.has(g.id) ? 'active' : ''}" data-gid="${g.id}">
              ${esc(g.name)}
            </button>
          `).join('')}
        </div>
        <div id="genreModalErr"></div>
        <div class="flex items-center" style="justify-content:space-between;gap:12px;margin-top:16px;">
          <span class="muted" style="font-size:0.84rem;">${selected.size} / 4 selected</span>
          <div class="flex gap-2">
            <button type="button" class="btn btn-ghost" id="genreSkipBtn">Cancel</button>
            <button type="button" class="btn btn-primary" id="genreSaveBtn">Save Preferences</button>
          </div>
        </div>
      `);

      document.getElementById('modalCloseBtn').onclick = closeModal;
      document.getElementById('genreSkipBtn').onclick = closeModal;
      document.querySelectorAll('#genreModalChips .chip').forEach((btn) => {
        btn.onclick = () => {
          const gid = Number(btn.dataset.gid);
          const errEl = document.getElementById('genreModalErr');
          if (selected.has(gid)) {
            selected.delete(gid);
            errEl.innerHTML = '';
          } else if (selected.size >= 4) {
            errEl.innerHTML = `<div class="alert alert-error">Max 4 genres allowed. Unselect one first.</div>`;
            return;
          } else {
            selected.add(gid);
            errEl.innerHTML = '';
          }
          draw();
        };
      });

      document.getElementById('genreSaveBtn').onclick = async () => {
        const errEl = document.getElementById('genreModalErr');
        if (selected.size === 0) {
          errEl.innerHTML = `<div class="alert alert-error">Please select at least 1 genre.</div>`;
          return;
        }
        const { ok, data } = await api('/api/user/genres', {
          method: 'POST',
          json: { genre_ids: Array.from(selected) },
        });
        if (!ok || !data.success) {
          errEl.innerHTML = `<div class="alert alert-error">${esc(data.message || 'Failed to save genres')}</div>`;
          return;
        }
        state.userGenres = data.genres || [];
        toast('Genre preferences saved! Updating recommendations…', 'success');
        closeModal();
        if (onSaved) onSaved();
      };
    };

    draw();
  }

  // ---------- COVER GALLERY MODAL ----------
  async function openCoverPicker(currentPath, onPick) {
    if (!state.covers) {
      const { data } = await api('/api/covers');
      state.covers = data.covers || [];
    }
    openModal(`
      <div class="modal-header">
        <div>
          <h2 class="modal-title">Cover Gallery</h2>
          <p class="muted" style="margin:4px 0 0;font-size:0.84rem;">Pick from ${state.covers.length} built-in Inkverse editorial covers.</p>
        </div>
        <button class="btn btn-ghost btn-icon" id="modalCloseBtn">${ICONS.close}</button>
      </div>
      <div class="cover-gallery-grid">
        ${state.covers.map((c) => `
          <div class="gallery-tile ${c.path === currentPath ? 'selected' : ''}" data-path="${esc(c.path)}" data-url="${esc(c.url)}">
            <img src="${esc(c.url)}" alt="${esc(c.filename)}" loading="lazy" />
          </div>
        `).join('')}
      </div>
    `, { wide: true });

    document.getElementById('modalCloseBtn').onclick = closeModal;
    document.querySelectorAll('.gallery-tile').forEach((tile) => {
      tile.onclick = () => {
        onPick(tile.dataset.path, tile.dataset.url);
        closeModal();
      };
    });
  }

  // ---------- VIEW: HOME ----------
  async function renderHome() {
    updateChrome('home');
    const root = document.getElementById('viewRoot');
    root.innerHTML = `<div class="skeleton" style="height:310px;margin-bottom:32px;"></div><div class="book-grid">${Array(6).fill('<div class="skeleton" style="aspect-ratio:2/3"></div>').join('')}</div>`;

    const [homeRes, storiesRes] = await Promise.all([
      api('/api/homepage'),
      api(`/api/stories?page=${state.latestPage}&per_page=10`),
    ]);

    const hp = (homeRes.data && homeRes.data.homepage) || {};
    const topPicks = hp.top_picks || [];
    const continueReading = hp.continue_reading || [];
    const recommended = hp.recommended || [];
    const userGenres = hp.user_genres || state.userGenres || [];
    const hero = topPicks[0];
    const latest = (storiesRes.data && storiesRes.data.stories) || [];
    const totalPages = (storiesRes.data && storiesRes.data.total_pages) || 1;

    root.innerHTML = `
      ${hero ? `
        <section class="hero">
          <div class="hero-bg" style="background-image:url('${esc(hero.cover_url)}')"></div>
          <div class="hero-scrim"></div>
          <div class="hero-inner">
            <div>
              <div class="hero-eyebrow">
                <span class="badge badge-gold">${ICONS.sparkle} #1 Top Pick</span>
                ${(hero.genres || []).slice(0, 2).map((g) => `<span class="badge">${esc(g.name)}</span>`).join('')}
              </div>
              <h1 class="hero-title">${esc(hero.title)}</h1>
              ${hero.subtitle ? `<p class="hero-subtitle">${esc(hero.subtitle)}</p>` : ''}
              <p class="hero-desc">${esc(hero.description)}</p>
              <div class="hero-meta">
                <span>by <strong>${esc(hero.author)}</strong></span>
                <span>${ICONS.eye} <strong>${formatNum(hero.reads)}</strong> reads</span>
                <span>${ICONS.heart} <strong>${formatNum(hero.likes)}</strong> likes</span>
                <span>Score: <strong>${formatNum(hero.popularity_score)}</strong></span>
              </div>
              <div class="hero-actions">
                <a href="#/read/${hero.id}/1" class="btn btn-primary btn-lg">${ICONS.bookOpen} Start Reading</a>
                <a href="#/story/${hero.id}" class="btn btn-secondary btn-lg">Story Details</a>
              </div>
            </div>
            <img class="hero-cover" src="${esc(hero.cover_url)}" alt="${esc(hero.title)}" />
          </div>
        </section>
      ` : ''}

      ${state.user && continueReading.length ? `
        <section class="section">
          <div class="section-header">
            <div>
              <h2 class="section-title">Continue Reading</h2>
              <p class="section-sub">Pick up right where you left off</p>
            </div>
            <a href="#/library" class="section-link">Open Library &rarr;</a>
          </div>
          <div class="continue-grid">
            ${continueReading.map((s) => {
              const chCount = Math.max(1, s.chapter_count || 1);
              const curCh = Math.min(chCount, Math.max(1, s.last_chapter || 1));
              const pct = Math.round((curCh / chCount) * 100);
              return `
                <a class="continue-card" href="#/read/${s.id}/${curCh}">
                  <img class="continue-cover" src="${esc(s.cover_url)}" alt="${esc(s.title)}" />
                  <div class="continue-info">
                    <h3 class="continue-title">${esc(s.title)}</h3>
                    <div class="continue-author">by ${esc(s.author)}</div>
                    <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
                    <div class="continue-foot">
                      <span>Chapter ${curCh} of ${chCount}</span>
                      <span style="color:#ff7c8b;font-weight:600;">Resume &rarr;</span>
                    </div>
                  </div>
                </a>
              `;
            }).join('')}
          </div>
        </section>
      ` : ''}

      <section class="section">
        <div class="section-header">
          <div>
            <h2 class="section-title">Top Picks</h2>
            <p class="section-sub">Ranked live by community popularity (reads + likes)</p>
          </div>
          <a href="#/discover" class="section-link">Explore All &rarr;</a>
        </div>
        <div class="shelf-scroll">
          ${topPicks.map((s, idx) => bookCardHtml(s, { rank: idx + 1 })).join('')}
        </div>
      </section>

      <section class="section">
        <div class="section-header">
          <div>
            <h2 class="section-title">Recommended For You</h2>
            <p class="section-sub">
              ${userGenres.length
                ? `Curated from your genres: ${userGenres.map((g) => `<strong style="color:#ff949e">${esc(g.name)}</strong>`).join(', ')}`
                : 'Pick your favorite genres to personalize this shelf'}
            </p>
          </div>
          <button class="btn btn-secondary btn-sm" id="homeCustomizeGenresBtn">
            ${userGenres.length ? 'Edit Genres' : 'Choose Genres'}
          </button>
        </div>
        <div class="shelf-scroll">
          ${recommended.map((s) => bookCardHtml(s)).join('')}
        </div>
      </section>

      <section class="section">
        <div class="section-header">
          <div>
            <h2 class="section-title">Latest Published</h2>
            <p class="section-sub">Fresh stories straight from the Inkverse community</p>
          </div>
          <span class="badge">${storiesRes.data.total || latest.length} stories</span>
        </div>
        <div class="book-grid">
          ${latest.map((s) => bookCardHtml(s)).join('')}
        </div>
        ${totalPages > 1 ? `
          <div class="pagination">
            <button class="btn btn-secondary btn-sm" id="prevPageBtn" ${state.latestPage <= 1 ? 'disabled' : ''}>&larr; Previous</button>
            <span class="muted" style="font-size:0.86rem;">Page ${state.latestPage} of ${totalPages}</span>
            <button class="btn btn-secondary btn-sm" id="nextPageBtn" ${state.latestPage >= totalPages ? 'disabled' : ''}>Next &rarr;</button>
          </div>
        ` : ''}
      </section>
    `;

    const custBtn = document.getElementById('homeCustomizeGenresBtn');
    if (custBtn) custBtn.onclick = () => openGenreModal(renderHome);

    const prevBtn = document.getElementById('prevPageBtn');
    const nextBtn = document.getElementById('nextPageBtn');
    if (prevBtn) prevBtn.onclick = () => { state.latestPage = Math.max(1, state.latestPage - 1); renderHome(); };
    if (nextBtn) nextBtn.onclick = () => { state.latestPage = Math.min(totalPages, state.latestPage + 1); renderHome(); };
  }

  // ---------- VIEW: DISCOVER ----------
  async function renderDiscover(params = {}) {
    updateChrome('discover');
    if (params.q !== undefined) state.discoverState.q = params.q;
    if (params.genre !== undefined) state.discoverState.genre = params.genre;

    const root = document.getElementById('viewRoot');
    const { q, genre, sort } = state.discoverState;

    root.innerHTML = `
      <div class="section-header">
        <div>
          <h1 class="section-title" style="font-size:1.9rem;">Discover Stories</h1>
          <p class="section-sub">Search by title, author, or subtitle and filter across all ${state.allGenres.length} genres</p>
        </div>
      </div>

      <div class="filter-panel">
        <div class="filter-top">
          <div class="filter-search">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
            <input type="search" id="discSearchInput" value="${esc(q)}" placeholder="Search books, authors, keywords…" />
          </div>
          <select id="discSortSelect" class="select-control" aria-label="Sort stories">
            <option value="popular" ${sort === 'popular' ? 'selected' : ''}>Most Popular</option>
            <option value="newest" ${sort === 'newest' ? 'selected' : ''}>Newest First</option>
            <option value="likes" ${sort === 'likes' ? 'selected' : ''}>Most Liked</option>
            <option value="reads" ${sort === 'reads' ? 'selected' : ''}>Most Read</option>
          </select>
        </div>
        <div class="chip-row" id="discGenreChips">
          <button type="button" class="chip ${genre === 'All' ? 'active' : ''}" data-genre="All">All</button>
          ${state.allGenres.map((g) => `
            <button type="button" class="chip ${genre === g.name ? 'active' : ''}" data-genre="${esc(g.name)}">${esc(g.name)}</button>
          `).join('')}
        </div>
      </div>

      <div id="discResults">
        <div class="book-grid">${Array(6).fill('<div class="skeleton" style="aspect-ratio:2/3"></div>').join('')}</div>
      </div>
    `;

    const loadResults = async () => {
      const qs = new URLSearchParams({
        q: state.discoverState.q,
        genre: state.discoverState.genre,
        sort: state.discoverState.sort,
      });
      const { data } = await api(`/api/stories/search?${qs.toString()}`);
      const books = data.books || [];
      const container = document.getElementById('discResults');
      if (!container) return;
      if (!books.length) {
        container.innerHTML = `
          <div class="empty-state">
            <h3>No stories matched your search</h3>
            <p>Try a different keyword or switch back to "All" genres to browse the full catalog.</p>
            <button class="btn btn-secondary" id="discResetBtn">Reset Filters</button>
          </div>
        `;
        document.getElementById('discResetBtn').onclick = () => {
          state.discoverState = { q: '', genre: 'All', sort: 'popular' };
          renderDiscover();
        };
        return;
      }
      container.innerHTML = `
        <p class="muted mb-4" style="font-size:0.86rem;">Showing <strong>${books.length}</strong> published ${books.length === 1 ? 'story' : 'stories'}</p>
        <div class="book-grid">${books.map((s) => bookCardHtml(s)).join('')}</div>
      `;
    };

    let timer;
    document.getElementById('discSearchInput').oninput = (e) => {
      clearTimeout(timer);
      state.discoverState.q = e.target.value;
      timer = setTimeout(loadResults, 220);
    };
    document.getElementById('discSortSelect').onchange = (e) => {
      state.discoverState.sort = e.target.value;
      loadResults();
    };
    document.querySelectorAll('#discGenreChips .chip').forEach((chip) => {
      chip.onclick = () => {
        state.discoverState.genre = chip.dataset.genre;
        document.querySelectorAll('#discGenreChips .chip').forEach((c) => c.classList.toggle('active', c === chip));
        loadResults();
      };
    });

    await loadResults();
  }

  // ---------- VIEW: STORY DETAILS ----------
  async function renderStoryDetail(storyId) {
    updateChrome('');
    const root = document.getElementById('viewRoot');
    root.innerHTML = `<div class="skeleton" style="height:340px;"></div>`;

    const { ok, data } = await api(`/api/stories/${storyId}`);
    if (!ok || !data.success) {
      root.innerHTML = `
        <div class="empty-state">
          <h3>Story unavailable</h3>
          <p>${esc(data.message || 'This story could not be found.')}</p>
          <a href="#/" class="btn btn-primary">Return Home</a>
        </div>
      `;
      return;
    }

    const s = data.story;
    const chapters = data.chapters || [];
    const startChapter = s.last_chapter && s.library_status === 'current' ? s.last_chapter : (chapters[0]?.chapter_number || 1);

    root.innerHTML = `
      <div class="mb-4">
        <button type="button" id="detBackBtn" class="btn btn-ghost btn-sm">${ICONS.back} Back</button>
      </div>

      <section class="detail-hero">
        <div class="hero-bg" style="background-image:url('${esc(s.cover_url)}')"></div>
        <div class="hero-scrim"></div>
        <div class="detail-inner">
          <img class="detail-cover" src="${esc(s.cover_url)}" alt="${esc(s.title)}" />
          <div>
            <div class="chip-row mb-3">
              ${s.status === 'draft' ? `<span class="badge badge-gold">Draft</span>` : `<span class="badge badge-green">Published</span>`}
              ${(s.genres || []).map((g) => `<a href="#/discover?genre=${encodeURIComponent(g.name)}" class="badge badge-crimson">${esc(g.name)}</a>`).join('')}
            </div>
            <h1 class="detail-title">${esc(s.title)}</h1>
            ${s.subtitle ? `<p class="detail-subtitle">${esc(s.subtitle)}</p>` : ''}
            <div class="detail-author">Written by <strong>${esc(s.author)}</strong> &middot; Published ${formatDate(s.created_at)}</div>

            <div class="stat-row">
              <div class="stat-pill"><div class="stat-pill-value" id="detReadsVal">${formatNum(s.reads)}</div><div class="stat-pill-label">Reads</div></div>
              <div class="stat-pill"><div class="stat-pill-value" id="detLikesVal">${formatNum(s.likes)}</div><div class="stat-pill-label">Likes</div></div>
              <div class="stat-pill"><div class="stat-pill-value">${chapters.length || 1}</div><div class="stat-pill-label">Chapters</div></div>
              <div class="stat-pill"><div class="stat-pill-value" id="detScoreVal">${formatNum(s.popularity_score)}</div><div class="stat-pill-label">Score</div></div>
            </div>

            <p class="detail-desc">${esc(s.description || 'No synopsis provided yet.')}</p>

            <div class="hero-actions">
              <a href="#/read/${s.id}/${startChapter}" class="btn btn-primary btn-lg">
                ${ICONS.bookOpen} ${s.library_status === 'current' ? `Continue Ch. ${startChapter}` : 'Start Reading'}
              </a>
              <button class="btn btn-secondary btn-lg" id="detLibraryBtn">
                ${ICONS.bookmark} ${s.library_status ? (s.library_status === 'current' ? 'Reading' : s.library_status === 'completed' ? 'Completed' : 'Saved') : 'Save to Library'}
              </button>
              <button class="btn ${s.liked ? 'btn-liked' : 'btn-secondary'} btn-lg" id="detLikeBtn">
                ${s.liked ? ICONS.heartFill : ICONS.heart} <span id="detLikeLabel">${s.liked ? 'Liked' : 'Like'}</span>
              </button>
            </div>

            ${s.is_owner ? `
              <div class="flex gap-2 mt-4" style="flex-wrap:wrap;padding-top:16px;border-top:1px solid var(--border);">
                <a href="#/write?edit=${s.id}" class="btn btn-secondary btn-sm">Edit Story</a>
                <a href="#/write/chapters/${s.id}" class="btn btn-secondary btn-sm">Manage Chapters</a>
                ${s.status === 'draft' ? `<button class="btn btn-primary btn-sm" id="detPublishBtn">Publish Now</button>` : ''}
                <button class="btn btn-danger btn-sm" id="detDeleteBtn">${ICONS.trash} Delete</button>
              </div>
            ` : ''}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-header">
          <div>
            <h2 class="section-title">Chapters</h2>
            <p class="section-sub">${chapters.length ? `${chapters.length} chapter${chapters.length > 1 ? 's' : ''} available` : 'Single-entry story'}</p>
          </div>
        </div>
        <div class="chapter-list">
          ${chapters.length ? chapters.map((ch) => `
            <a class="chapter-row" href="#/read/${s.id}/${ch.chapter_number}">
              <div>
                <div class="chapter-num">Chapter ${ch.chapter_number}</div>
                <div class="chapter-title">${esc(ch.title)}</div>
              </div>
              <span class="muted" style="font-size:0.84rem;font-weight:600;">Read &rarr;</span>
            </a>
          `).join('') : `
            <a class="chapter-row" href="#/read/${s.id}/1">
              <div>
                <div class="chapter-num">Story Entry</div>
                <div class="chapter-title">${esc(s.title)}</div>
              </div>
              <span class="muted" style="font-size:0.84rem;font-weight:600;">Read &rarr;</span>
            </a>
          `}
        </div>
      </section>
    `;

    const detBackBtn = document.getElementById('detBackBtn');
    if (detBackBtn) detBackBtn.onclick = () => history.back();

    // Library toggle
    document.getElementById('detLibraryBtn').onclick = async () => {
      if (!requireAuth('Sign in to save stories to your library.')) return;
      if (s.library_status) {
        const { ok: rmOk } = await api(`/api/library/${s.id}?by=story`, { method: 'DELETE' });
        if (rmOk) {
          toast('Removed from library', 'info');
          renderStoryDetail(storyId);
        }
      } else {
        const { ok: svOk } = await api('/api/library', {
          method: 'POST',
          json: { story_id: s.id, status: 'saved', last_chapter: 1 },
        });
        if (svOk) {
          toast('Saved to your Library!', 'success');
          renderStoryDetail(storyId);
        }
      }
    };

    // Like toggle
    document.getElementById('detLikeBtn').onclick = async () => {
      if (!requireAuth('Sign in to like stories.')) return;
      const { ok: lkOk, data: lkData } = await api(`/api/stories/${s.id}/like`, { method: 'POST' });
      if (lkOk && lkData.success) {
        s.liked = lkData.liked;
        s.likes = lkData.likes;
        document.getElementById('detLikesVal').textContent = formatNum(lkData.likes);
        document.getElementById('detScoreVal').textContent = formatNum(lkData.popularity_score);
        const btn = document.getElementById('detLikeBtn');
        btn.className = `btn ${lkData.liked ? 'btn-liked' : 'btn-secondary'} btn-lg`;
        btn.innerHTML = `${lkData.liked ? ICONS.heartFill : ICONS.heart} <span id="detLikeLabel">${lkData.liked ? 'Liked' : 'Like'}</span>`;
        toast(lkData.liked ? 'Added to favorites!' : 'Like removed', 'info');
      }
    };

    const pubBtn = document.getElementById('detPublishBtn');
    if (pubBtn) {
      pubBtn.onclick = async () => {
        const { ok: pOk } = await api(`/api/stories/${s.id}/publish`, { method: 'POST' });
        if (pOk) {
          toast('Story published to Inkverse!', 'success');
          renderStoryDetail(storyId);
        }
      };
    }

    const delBtn = document.getElementById('detDeleteBtn');
    if (delBtn) {
      delBtn.onclick = () => confirmDeleteStory(s.id, s.title, () => { location.hash = '#/write?tab=published'; });
    }
  }

  // ---------- VIEW: CHAPTER READER ----------
  async function renderReader(storyId, chapterNumber = 1) {
    document.getElementById('app').classList.add('reader-mode');
    const root = document.getElementById('viewRoot');
    root.innerHTML = `<div style="padding:80px;text-align:center;" class="muted">Opening chapter…</div>`;

    const [storyRes, chRes] = await Promise.all([
      api(`/api/stories/${storyId}`),
      api(`/api/stories/${storyId}/chapters`),
    ]);

    if (!storyRes.ok || !storyRes.data.success) {
      document.getElementById('app').classList.remove('reader-mode');
      root.innerHTML = `<div class="empty-state"><h3>Could not open story</h3><a href="#/" class="btn btn-primary">Home</a></div>`;
      return;
    }

    const story = storyRes.data.story;
    const chapters = chRes.data.chapters || [];
    let current = chapters.find((c) => Number(c.chapter_number) === Number(chapterNumber)) || chapters[0];

    if (!current) {
      current = { chapter_number: 1, title: story.title, content: story.content || story.description || '' };
    }

    // Increment reads & mark as current in library
    api(`/api/stories/${storyId}/read`, {
      method: 'POST',
      json: { chapter_number: current.chapter_number, increment: true, mark_current: true },
    });

    const curIndex = chapters.findIndex((c) => Number(c.chapter_number) === Number(current.chapter_number));
    const prevCh = curIndex > 0 ? chapters[curIndex - 1] : null;
    const nextCh = curIndex >= 0 && curIndex < chapters.length - 1 ? chapters[curIndex + 1] : null;
    const paragraphs = String(current.content || '')
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    const prefs = state.readerPrefs;
    root.innerHTML = `
      <div class="reader-shell" id="readerShell" data-theme="${esc(prefs.theme)}">
        <div class="reader-progress-track"><div class="reader-progress-bar" id="readerProgress"></div></div>
        <header class="reader-topbar">
          <a href="#/story/${story.id}" class="btn btn-ghost btn-sm">${ICONS.back} Story</a>
          <div class="reader-book-meta">
            <div class="reader-book-title">${esc(story.title)}</div>
            <div class="reader-chapter-label">Chapter ${current.chapter_number}${chapters.length ? ` of ${chapters.length}` : ''}</div>
          </div>
          <div class="reader-controls">
            ${chapters.length > 1 ? `
              <select class="select-control" id="readerChSelect" style="height:36px;padding:0 10px;font-size:0.82rem;">
                ${chapters.map((c) => `<option value="${c.chapter_number}" ${c.chapter_number === current.chapter_number ? 'selected' : ''}>Ch. ${c.chapter_number}</option>`).join('')}
              </select>
            ` : ''}
            <button class="btn btn-ghost btn-icon" id="readerSettingsToggle" title="Reading Settings">${ICONS.settings}</button>
          </div>
        </header>

        <div class="reader-settings-bar hidden" id="readerSettingsBar">
          <span style="font-size:0.78rem;opacity:0.7;">Theme:</span>
          <button class="chip ${prefs.theme === 'dark' ? 'active' : ''}" data-rtheme="dark">Obsidian</button>
          <button class="chip ${prefs.theme === 'parchment' ? 'active' : ''}" data-rtheme="parchment">Parchment</button>
          <button class="chip ${prefs.theme === 'paper' ? 'active' : ''}" data-rtheme="paper">Paper</button>
          <span style="font-size:0.78rem;opacity:0.7;margin-left:8px;">Font:</span>
          <button class="chip ${prefs.font === 'serif' ? 'active' : ''}" data-rfont="serif">Serif</button>
          <button class="chip ${prefs.font === 'sans' ? 'active' : ''}" data-rfont="sans">Sans</button>
          <span style="font-size:0.78rem;opacity:0.7;margin-left:8px;">Size:</span>
          <button class="btn btn-secondary btn-sm" id="fontDownBtn">A-</button>
          <span id="fontSizeVal" style="font-size:0.84rem;min-width:32px;text-align:center;">${prefs.size}px</span>
          <button class="btn btn-secondary btn-sm" id="fontUpBtn">A+</button>
        </div>

        <article class="reader-article">
          <div class="reader-heading-kicker">Chapter ${current.chapter_number}</div>
          <h1 class="reader-heading-title">${esc(current.title)}</h1>
          <div class="reader-prose ${prefs.font === 'sans' ? 'sans' : ''}" id="readerProse" style="font-size:${prefs.size}px;">
            ${paragraphs.map((p) => `<p>${esc(p).replace(/\n/g, '<br/>')}</p>`).join('')}
          </div>

          <div class="reader-nav-footer">
            ${prevCh ? `<a href="#/read/${story.id}/${prevCh.chapter_number}" class="btn btn-secondary">&larr; Chapter ${prevCh.chapter_number}</a>` : `<a href="#/story/${story.id}" class="btn btn-ghost">&larr; Back to Story</a>`}
            <span style="font-size:0.84rem;opacity:0.65;">${current.chapter_number} / ${chapters.length || 1}</span>
            ${nextCh ? `<a href="#/read/${story.id}/${nextCh.chapter_number}" class="btn btn-primary">Chapter ${nextCh.chapter_number} &rarr;</a>` : `<a href="#/story/${story.id}" class="btn btn-primary">Finish &amp; Return</a>`}
          </div>
        </article>
      </div>
    `;

    const savePrefs = () => localStorage.setItem('inkverse_reader_prefs', JSON.stringify(state.readerPrefs));
    document.getElementById('readerSettingsToggle').onclick = () => {
      document.getElementById('readerSettingsBar').classList.toggle('hidden');
    };
    const chSel = document.getElementById('readerChSelect');
    if (chSel) chSel.onchange = (e) => { location.hash = `#/read/${story.id}/${e.target.value}`; };

    document.querySelectorAll('[data-rtheme]').forEach((b) => {
      b.onclick = () => {
        state.readerPrefs.theme = b.dataset.rtheme;
        document.getElementById('readerShell').dataset.theme = b.dataset.rtheme;
        document.querySelectorAll('[data-rtheme]').forEach((x) => x.classList.toggle('active', x === b));
        savePrefs();
      };
    });
    document.querySelectorAll('[data-rfont]').forEach((b) => {
      b.onclick = () => {
        state.readerPrefs.font = b.dataset.rfont;
        document.getElementById('readerProse').classList.toggle('sans', b.dataset.rfont === 'sans');
        document.querySelectorAll('[data-rfont]').forEach((x) => x.classList.toggle('active', x === b));
        savePrefs();
      };
    });
    document.getElementById('fontDownBtn').onclick = () => {
      state.readerPrefs.size = Math.max(14, state.readerPrefs.size - 2);
      document.getElementById('readerProse').style.fontSize = `${state.readerPrefs.size}px`;
      document.getElementById('fontSizeVal').textContent = `${state.readerPrefs.size}px`;
      savePrefs();
    };
    document.getElementById('fontUpBtn').onclick = () => {
      state.readerPrefs.size = Math.min(26, state.readerPrefs.size + 2);
      document.getElementById('readerProse').style.fontSize = `${state.readerPrefs.size}px`;
      document.getElementById('fontSizeVal').textContent = `${state.readerPrefs.size}px`;
      savePrefs();
    };

    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      const pct = total > 0 ? Math.min(100, Math.round((window.scrollY / total) * 100)) : 100;
      const bar = document.getElementById('readerProgress');
      if (bar) bar.style.width = `${pct}%`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    state.cleanupReader = () => {
      window.removeEventListener('scroll', onScroll);
      document.getElementById('app').classList.remove('reader-mode');
    };
  }

  // ---------- VIEW: LIBRARY ----------
  async function renderLibrary(activeTab = 'current') {
    updateChrome('library');
    if (!requireAuth('Sign in to view your personal Library.')) return;
    const root = document.getElementById('viewRoot');

    const { data } = await api(`/api/library?status=${encodeURIComponent(activeTab)}`);
    const items = data.items || [];

    root.innerHTML = `
      <div class="section-header">
        <div>
          <h1 class="section-title" style="font-size:1.9rem;">Your Library</h1>
          <p class="section-sub">Track stories you’re reading and titles saved for later</p>
        </div>
        <a href="#/discover" class="btn btn-secondary btn-sm">Find More Stories</a>
      </div>

      <div class="tabs" id="libTabs">
        <button class="tab-btn ${activeTab === 'current' ? 'active' : ''}" data-tab="current">Currently Reading</button>
        <button class="tab-btn ${activeTab === 'saved' ? 'active' : ''}" data-tab="saved">Saved for Later</button>
        <button class="tab-btn ${activeTab === 'completed' ? 'active' : ''}" data-tab="completed">Completed</button>
        <button class="tab-btn ${activeTab === 'all' ? 'active' : ''}" data-tab="all">All</button>
      </div>

      ${items.length ? `
        <div class="studio-list">
          ${items.map((item) => `
            <div class="studio-item">
              <a href="#/story/${item.story_id}">
                <img src="${esc(item.cover_url)}" alt="${esc(item.title)}" />
              </a>
              <div class="studio-item-body">
                <div class="flex items-center gap-2 mb-3">
                  <span class="badge ${item.library_status === 'current' ? 'badge-crimson' : item.library_status === 'completed' ? 'badge-green' : 'badge-gold'}">${item.library_status === 'current' ? 'Currently Reading' : item.library_status === 'completed' ? 'Completed' : 'Saved'}</span>
                  ${item.genre ? `<span class="badge">${esc(item.genre)}</span>` : ''}
                </div>
                <a href="#/story/${item.story_id}"><h3 style="font-family:var(--font-serif);margin:0 0 3px;font-size:1.18rem;">${esc(item.title)}</h3></a>
                <div class="muted" style="font-size:0.84rem;">by ${esc(item.author)} &middot; Chapter ${item.last_chapter || 1} of ${item.chapter_count || 1}</div>
              </div>
              <div class="studio-item-actions">
                <a href="#/read/${item.story_id}/${item.last_chapter || 1}" class="btn btn-primary btn-sm">${item.library_status === 'current' ? 'Resume' : 'Read'}</a>
                <button class="btn btn-secondary btn-sm" data-move="${item.story_id}" data-target="${item.library_status === 'current' ? 'saved' : 'current'}">
                  ${item.library_status === 'current' ? 'Move to Saved' : 'Mark Reading'}
                </button>
                ${item.library_status !== 'completed' ? `<button class="btn btn-ghost btn-sm" data-move="${item.story_id}" data-target="completed">Mark Done</button>` : ''}
                <button class="btn btn-danger btn-sm" data-remove="${item.library_id}">${ICONS.trash}</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="empty-state">
          <h3>No stories here yet</h3>
          <p>${activeTab === 'current' ? 'Open any story and start reading—it will automatically show up in Currently Reading.' : 'Save stories from any story details page to build your reading shelf.'}</p>
          <a href="#/discover" class="btn btn-primary">Explore Stories</a>
        </div>
      `}
    `;

    document.querySelectorAll('#libTabs .tab-btn').forEach((btn) => {
      btn.onclick = () => renderLibrary(btn.dataset.tab);
    });
    document.querySelectorAll('[data-move]').forEach((btn) => {
      btn.onclick = async () => {
        await api('/api/library', {
          method: 'POST',
          json: { story_id: Number(btn.dataset.move), status: btn.dataset.target },
        });
        const msg = btn.dataset.target === 'current' ? 'Currently Reading' : btn.dataset.target === 'completed' ? 'Completed' : 'Saved';
        toast(`Moved to ${msg}`, 'success');
        renderLibrary(activeTab);
      };
    });
    document.querySelectorAll('[data-remove]').forEach((btn) => {
      btn.onclick = async () => {
        await api(`/api/library/${btn.dataset.remove}`, { method: 'DELETE' });
        toast('Removed from library', 'info');
        renderLibrary(activeTab);
      };
    });
  }

  // ---------- DELETE CONFIRMATION ----------
  function confirmDeleteStory(storyId, title, onDone) {
    openModal(`
      <div class="modal-header">
        <h2 class="modal-title">Delete Story?</h2>
        <button class="btn btn-ghost btn-icon" id="modalCloseBtn">${ICONS.close}</button>
      </div>
      <p class="muted">Are you sure you want to permanently delete <strong>${esc(title)}</strong> and all of its chapters? This cannot be undone.</p>
      <div class="flex gap-2" style="justify-content:flex-end;margin-top:22px;">
        <button class="btn btn-ghost" id="delCancelBtn">Cancel</button>
        <button class="btn btn-danger" id="delConfirmBtn">Delete Forever</button>
      </div>
    `);
    document.getElementById('modalCloseBtn').onclick = closeModal;
    document.getElementById('delCancelBtn').onclick = closeModal;
    document.getElementById('delConfirmBtn').onclick = async () => {
      const { ok, data } = await api(`/api/stories/${storyId}`, { method: 'DELETE' });
      closeModal();
      if (ok && data.success) {
        toast('Story deleted successfully.', 'success');
        if (onDone) onDone();
      } else {
        toast(data.message || 'Failed to delete story', 'error');
      }
    };
  }

  // ---------- VIEW: WRITER STUDIO ----------
  async function renderWrite(query = {}) {
    updateChrome('write');
    if (!requireAuth('Sign in to write and publish stories.')) return;
    const root = document.getElementById('viewRoot');
    const tab = query.tab || (query.edit ? 'editor' : 'editor');
    const editId = query.edit ? Number(query.edit) : null;

    let editStory = null;
    if (editId) {
      const { ok, data } = await api(`/api/stories/${editId}`);
      if (ok && data.success && data.story.is_owner) {
        editStory = data.story;
      }
    }

    root.innerHTML = `
      <div class="section-header">
        <div>
          <h1 class="section-title" style="font-size:1.9rem;">Writer Studio</h1>
          <p class="section-sub">Craft drafts, upload covers, manage chapters, and publish to Inkverse</p>
        </div>
      </div>

      <div class="tabs" id="writeTabs">
        <button class="tab-btn ${tab === 'editor' ? 'active' : ''}" data-wtab="editor">${editStory ? 'Edit Story' : 'New Story'}</button>
        <button class="tab-btn ${tab === 'drafts' ? 'active' : ''}" data-wtab="drafts">My Drafts</button>
        <button class="tab-btn ${tab === 'published' ? 'active' : ''}" data-wtab="published">Published Stories</button>
      </div>

      <div id="writeTabBody"></div>
    `;

    document.querySelectorAll('#writeTabs .tab-btn').forEach((btn) => {
      btn.onclick = () => {
        const next = btn.dataset.wtab;
        location.hash = next === 'editor' ? '#/write' : `#/write?tab=${next}`;
      };
    });

    const body = document.getElementById('writeTabBody');

    if (tab === 'drafts') {
      const { data } = await api('/api/user/drafts');
      const drafts = data.drafts || [];
      if (!drafts.length) {
        body.innerHTML = `<div class="empty-state"><h3>No drafts saved</h3><p>Start a new story and save it as a draft whenever inspiration strikes.</p><a href="#/write" class="btn btn-primary">Write a Draft</a></div>`;
        return;
      }
      body.innerHTML = `<div class="studio-list">${drafts.map((d) => `
        <div class="studio-item">
          <img src="${esc(d.cover_url)}" alt="${esc(d.title)}" />
          <div class="studio-item-body">
            <div class="flex items-center gap-2 mb-3">
              <span class="badge badge-gold">Draft</span>
              ${d.genre ? `<span class="badge">${esc(d.genre)}</span>` : ''}
            </div>
            <h3 style="font-family:var(--font-serif);margin:0 0 4px;">${esc(d.title)}</h3>
            <div class="muted" style="font-size:0.82rem;">Updated ${formatDate(d.updated_at || d.created_at)}</div>
          </div>
          <div class="studio-item-actions">
            <a href="#/write?edit=${d.id}" class="btn btn-secondary btn-sm">Edit</a>
            <button class="btn btn-primary btn-sm" data-pub="${d.id}">Publish</button>
            <button class="btn btn-danger btn-sm" data-del="${d.id}" data-title="${esc(d.title)}">${ICONS.trash}</button>
          </div>
        </div>
      `).join('')}</div>`;
      body.querySelectorAll('[data-pub]').forEach((b) => {
        b.onclick = async () => {
          const { ok } = await api(`/api/stories/${b.dataset.pub}/publish`, { method: 'POST' });
          if (ok) { toast('Draft published!', 'success'); renderWrite({ tab: 'published' }); }
        };
      });
      body.querySelectorAll('[data-del]').forEach((b) => {
        b.onclick = () => confirmDeleteStory(Number(b.dataset.del), b.dataset.title, () => renderWrite({ tab: 'drafts' }));
      });
      return;
    }

    if (tab === 'published') {
      const { data } = await api('/api/user/stories');
      const stories = data.stories || [];
      if (!stories.length) {
        body.innerHTML = `<div class="empty-state"><h3>No published stories yet</h3><p>Publish your first story from the editor or your drafts folder.</p><a href="#/write" class="btn btn-primary">Write Story</a></div>`;
        return;
      }
      body.innerHTML = `<div class="studio-list">${stories.map((s) => `
        <div class="studio-item">
          <a href="#/story/${s.id}"><img src="${esc(s.cover_url)}" alt="${esc(s.title)}" /></a>
          <div class="studio-item-body">
            <div class="flex items-center gap-2 mb-3">
              <span class="badge badge-green">Published</span>
              <span class="muted" style="font-size:0.78rem;">${ICONS.eye} ${formatNum(s.reads)} &middot; ${ICONS.heart} ${formatNum(s.likes)}</span>
            </div>
            <a href="#/story/${s.id}"><h3 style="font-family:var(--font-serif);margin:0 0 4px;">${esc(s.title)}</h3></a>
            <div class="muted" style="font-size:0.82rem;">${s.chapter_count || 1} chapter${(s.chapter_count || 1) > 1 ? 's' : ''} &middot; Updated ${formatDate(s.updated_at || s.created_at)}</div>
          </div>
          <div class="studio-item-actions">
            <a href="#/write/chapters/${s.id}" class="btn btn-secondary btn-sm">Chapters</a>
            <a href="#/write?edit=${s.id}" class="btn btn-secondary btn-sm">Edit</a>
            <button class="btn btn-danger btn-sm" data-del="${s.id}" data-title="${esc(s.title)}">${ICONS.trash}</button>
          </div>
        </div>
      `).join('')}</div>`;
      body.querySelectorAll('[data-del]').forEach((b) => {
        b.onclick = () => confirmDeleteStory(Number(b.dataset.del), b.dataset.title, () => renderWrite({ tab: 'published' }));
      });
      return;
    }

    // Editor tab
    let coverPath = editStory ? editStory.cover_image : 'uploads/covers/default_cover1.jpg';
    let coverUrl = editStory ? editStory.cover_url : '/uploads/covers/default_cover1.jpg';
    const selectedGenres = new Set(editStory ? (editStory.genres || []).map((g) => g.id) : []);

    body.innerHTML = `
      <div class="editor-grid">
        <div class="card">
          <div id="editorAlert"></div>
          <div class="form-group">
            <label class="form-label" for="edTitle">Story Title *</label>
            <input class="form-input" id="edTitle" placeholder="e.g. Ashes Over the Citadel" value="${esc(editStory?.title || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="edSubtitle">Subtitle / Tagline</label>
            <input class="form-input" id="edSubtitle" placeholder="A compelling one-line hook" value="${esc(editStory?.subtitle || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="edDesc">Synopsis</label>
            <textarea class="form-textarea short" id="edDesc" placeholder="Summarize the premise without spoiling the twist…">${esc(editStory?.description || '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Genres</label>
            <div class="chip-row" id="edGenreChips">
              ${state.allGenres.map((g) => `<button type="button" class="chip ${selectedGenres.has(g.id) ? 'active' : ''}" data-gid="${g.id}">${esc(g.name)}</button>`).join('')}
            </div>
          </div>
          <div class="form-group">
            <div class="flex items-center" style="justify-content:space-between;">
              <label class="form-label" for="edContent" style="margin:0;">Story Content *</label>
              <span class="subtle" id="edWordCount" style="font-size:0.78rem;">0 words</span>
            </div>
            <textarea class="form-textarea" id="edContent" style="margin-top:7px;" placeholder="Begin your story here…">${esc(editStory?.content || '')}</textarea>
          </div>
          <div class="flex gap-2" style="flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary" id="edSaveDraftBtn">${editStory ? 'Save Changes as Draft' : 'Save as Draft'}</button>
            <button type="button" class="btn btn-primary" id="edPublishBtn">${editStory?.status === 'published' ? 'Update Published Story' : 'Publish Story'}</button>
            ${editStory ? `<a href="#/write/chapters/${editStory.id}" class="btn btn-ghost">Manage Chapters &rarr;</a>` : ''}
          </div>
        </div>

        <aside class="card">
          <label class="form-label">Book Cover</label>
          <div class="cover-preview-box">
            <img id="edCoverPreview" src="${esc(coverUrl)}" alt="Selected story cover" />
          </div>
          <input type="file" id="edCoverFile" accept="image/jpeg,image/png,image/gif,image/webp" hidden />
          <div class="flex gap-2" style="flex-direction:column;">
            <button type="button" class="btn btn-secondary btn-sm w-full" id="edUploadCoverBtn">${ICONS.upload} Upload Cover Image</button>
            <button type="button" class="btn btn-ghost btn-sm w-full" id="edPickGalleryBtn">Choose from Gallery (47)</button>
          </div>
          <p class="form-hint">JPEG, PNG, GIF, or WebP up to 5 MB. Recommended portrait 2:3 ratio.</p>
        </aside>
      </div>
    `;

    const contentEl = document.getElementById('edContent');
    const updateWords = () => {
      const words = contentEl.value.trim() ? contentEl.value.trim().split(/\s+/).length : 0;
      document.getElementById('edWordCount').textContent = `${words} word${words === 1 ? '' : 's'}`;
    };
    contentEl.oninput = updateWords;
    updateWords();

    document.querySelectorAll('#edGenreChips .chip').forEach((chip) => {
      chip.onclick = () => {
        const gid = Number(chip.dataset.gid);
        if (selectedGenres.has(gid)) {
          selectedGenres.delete(gid);
          chip.classList.remove('active');
        } else {
          selectedGenres.add(gid);
          chip.classList.add('active');
        }
      };
    });

    document.getElementById('edPickGalleryBtn').onclick = () => {
      openCoverPicker(coverPath, (newPath, newUrl) => {
        coverPath = newPath;
        coverUrl = newUrl;
        document.getElementById('edCoverPreview').src = newUrl;
      });
    };

    document.getElementById('edUploadCoverBtn').onclick = () => document.getElementById('edCoverFile').click();
    document.getElementById('edCoverFile').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const fd = new FormData();
      fd.append('image', file);
      if (editStory) fd.append('story_id', String(editStory.id));
      const { ok, data } = await api('/api/upload/cover', { method: 'POST', body: fd });
      if (ok && data.success) {
        coverPath = data.image_path;
        coverUrl = data.full_url;
        document.getElementById('edCoverPreview').src = data.full_url;
        toast('Cover uploaded!', 'success');
      } else {
        toast(data.message || 'Cover upload failed', 'error');
      }
    };

    const submitStory = async (status) => {
      const alertEl = document.getElementById('editorAlert');
      const payload = {
        title: document.getElementById('edTitle').value.trim(),
        subtitle: document.getElementById('edSubtitle').value.trim(),
        description: document.getElementById('edDesc').value.trim(),
        content: contentEl.value.trim(),
        genre_ids: Array.from(selectedGenres),
        cover_image: coverPath,
        status,
      };
      if (!payload.title || !payload.content) {
        alertEl.innerHTML = `<div class="alert alert-error">Title and content are required.</div>`;
        return;
      }
      alertEl.innerHTML = '';
      const url = editStory ? `/api/stories/${editStory.id}` : '/api/stories';
      const method = editStory ? 'PUT' : 'POST';
      const { ok, data } = await api(url, { method, json: payload });
      if (!ok || !data.success) {
        alertEl.innerHTML = `<div class="alert alert-error">${esc(data.message || 'Could not save story')}</div>`;
        return;
      }
      toast(status === 'published' ? 'Story published!' : 'Draft saved!', 'success');
      const targetId = editStory ? editStory.id : data.story_id;
      location.hash = status === 'published' ? `#/story/${targetId}` : '#/write?tab=drafts';
    };

    document.getElementById('edSaveDraftBtn').onclick = () => submitStory('draft');
    document.getElementById('edPublishBtn').onclick = () => submitStory('published');
  }

  // ---------- VIEW: CHAPTER MANAGER ----------
  async function renderChapterManager(storyId) {
    updateChrome('write');
    if (!requireAuth('Sign in to manage chapters.')) return;
    const root = document.getElementById('viewRoot');
    const [storyRes, chRes] = await Promise.all([
      api(`/api/stories/${storyId}`),
      api(`/api/stories/${storyId}/chapters`),
    ]);
    if (!storyRes.ok || !storyRes.data.story?.is_owner) {
      root.innerHTML = `<div class="empty-state"><h3>Not authorized</h3><a href="#/write?tab=published" class="btn btn-primary">Back to Studio</a></div>`;
      return;
    }

    const story = storyRes.data.story;
    const chapters = chRes.data.chapters || [];
    const nextNum = chapters.length ? Math.max(...chapters.map((c) => Number(c.chapter_number))) + 1 : 1;

    root.innerHTML = `
      <div class="mb-4 flex items-center gap-2">
        <a href="#/write?tab=published" class="btn btn-ghost btn-sm">${ICONS.back} Writer Studio</a>
        <a href="#/story/${story.id}" class="btn btn-secondary btn-sm">View Story</a>
      </div>
      <h1 class="section-title mb-3" style="font-size:1.85rem;">Chapters — ${esc(story.title)}</h1>

      <div class="editor-grid">
        <div class="card">
          <h3 style="font-family:var(--font-serif);margin:0 0 14px;" id="chFormHeading">Add Chapter ${nextNum}</h3>
          <div class="form-group">
            <label class="form-label" for="chNum">Chapter Number</label>
            <input class="form-input" type="number" min="1" id="chNum" value="${nextNum}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="chTitle">Chapter Title</label>
            <input class="form-input" id="chTitle" placeholder="e.g. Into the Glass Vault" />
          </div>
          <div class="form-group">
            <label class="form-label" for="chContent">Chapter Content *</label>
            <textarea class="form-textarea" id="chContent" placeholder="Write the chapter prose…"></textarea>
          </div>
          <button class="btn btn-primary" id="chSaveBtn">Save Chapter</button>
        </div>

        <aside class="card">
          <h3 style="font-family:var(--font-serif);margin:0 0 12px;">Existing (${chapters.length})</h3>
          <div class="flex" style="flex-direction:column;gap:8px;">
            ${chapters.length ? chapters.map((c) => `
              <button type="button" class="chapter-row" style="width:100%;text-align:left;padding:12px 14px;" data-edit-ch="${c.chapter_number}">
                <div>
                  <div class="chapter-num">Ch. ${c.chapter_number}</div>
                  <div class="chapter-title" style="font-size:0.95rem;">${esc(c.title)}</div>
                </div>
                <span class="subtle" style="font-size:0.78rem;">Edit</span>
              </button>
            `).join('') : `<p class="muted" style="font-size:0.86rem;">No chapters yet. Add Chapter 1 using the form.</p>`}
          </div>
        </aside>
      </div>
    `;

    document.querySelectorAll('[data-edit-ch]').forEach((btn) => {
      btn.onclick = () => {
        const ch = chapters.find((x) => Number(x.chapter_number) === Number(btn.dataset.editCh));
        if (!ch) return;
        document.getElementById('chFormHeading').textContent = `Editing Chapter ${ch.chapter_number}`;
        document.getElementById('chNum').value = ch.chapter_number;
        document.getElementById('chTitle').value = ch.title;
        document.getElementById('chContent').value = ch.content;
      };
    });

    document.getElementById('chSaveBtn').onclick = async () => {
      const payload = {
        chapter_number: Number(document.getElementById('chNum').value || 1),
        title: document.getElementById('chTitle').value.trim(),
        content: document.getElementById('chContent').value.trim(),
      };
      if (!payload.content) {
        toast('Chapter content is required', 'error');
        return;
      }
      const { ok, data } = await api(`/api/stories/${story.id}/chapters`, { method: 'POST', json: payload });
      if (ok && data.success) {
        toast(data.message || 'Chapter saved!', 'success');
        renderChapterManager(story.id);
      } else {
        toast(data.message || 'Failed to save chapter', 'error');
      }
    };
  }

  // ---------- VIEW: PROFILE ----------
  async function renderProfile() {
    updateChrome('profile');
    if (!requireAuth('Sign in to view your profile.')) return;
    const root = document.getElementById('viewRoot');

    const { ok, data } = await api('/api/profile');
    if (!ok || !data.success) {
      toast('Session expired. Please sign in again.', 'info');
      state.user = null;
      location.hash = '#/login';
      return;
    }

    state.user = data.data;
    state.userGenres = data.genres || [];
    const stats = data.stats || {};

    root.innerHTML = `
      <div class="card mb-4">
        <div class="profile-header">
          <div style="position:relative;">
            ${renderAvatar(state.user, 'lg')}
          </div>
          <div style="flex:1;min-width:220px;">
            <h1 style="font-family:var(--font-serif);font-size:2rem;margin:0 0 4px;">${esc(state.user.username)}</h1>
            <div class="muted">${esc(state.user.email)} &middot; Member since ${formatDate(state.user.created_at)}</div>
            <div class="flex gap-2 mt-4" style="flex-wrap:wrap;">
              <input type="file" id="profAvatarFile" accept="image/jpeg,image/png,image/gif,image/webp" hidden />
              <button class="btn btn-secondary btn-sm" id="profUploadAvatarBtn">${ICONS.upload} Change Photo</button>
              <a href="#/write?tab=drafts" class="btn btn-secondary btn-sm">My Drafts (${stats.drafts_count || 0})</a>
              <button class="btn btn-danger btn-sm" id="logoutBtn">Sign Out</button>
            </div>
          </div>
        </div>

        <div class="profile-stats">
          <div class="stat-pill"><div class="stat-pill-value">${stats.published_count || 0}</div><div class="stat-pill-label">Published</div></div>
          <div class="stat-pill"><div class="stat-pill-value">${stats.drafts_count || 0}</div><div class="stat-pill-label">Drafts</div></div>
          <div class="stat-pill"><div class="stat-pill-value">${formatNum(stats.total_reads)}</div><div class="stat-pill-label">Total Reads</div></div>
          <div class="stat-pill"><div class="stat-pill-value">${formatNum(stats.total_likes)}</div><div class="stat-pill-label">Total Likes</div></div>
          <div class="stat-pill"><div class="stat-pill-value">${stats.library_count || 0}</div><div class="stat-pill-label">In Library</div></div>
        </div>
      </div>

      <div class="profile-grid">
        <div class="card">
          <h2 class="section-title mb-3">Account Details</h2>
          <div id="profAlert"></div>
          <div class="form-group">
            <label class="form-label" for="profUsername">Username</label>
            <input class="form-input" id="profUsername" value="${esc(state.user.username)}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="profEmail">Email Address</label>
            <input class="form-input" type="email" id="profEmail" value="${esc(state.user.email)}" />
          </div>
          <button class="btn btn-primary" id="profSaveBtn">Save Changes</button>
        </div>

        <div class="card">
          <div class="flex items-center" style="justify-content:space-between;margin-bottom:12px;">
            <h2 class="section-title" style="margin:0;">Favorite Genres</h2>
            <span class="badge badge-crimson">${state.userGenres.length} / 4</span>
          </div>
          <p class="muted mb-4" style="font-size:0.88rem;">Your selected genres shape the <strong>Recommended For You</strong> shelf on the Home feed.</p>
          <div class="chip-row mb-4">
            ${state.userGenres.length
              ? state.userGenres.map((g) => `<span class="chip active">${esc(g.name)}</span>`).join('')
              : `<span class="muted">No genres selected yet.</span>`}
          </div>
          <button class="btn btn-secondary" id="profEditGenresBtn">Customize Genres</button>
        </div>
      </div>
    `;

    document.getElementById('profUploadAvatarBtn').onclick = () => document.getElementById('profAvatarFile').click();
    document.getElementById('profAvatarFile').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const fd = new FormData();
      fd.append('profile_image', file);
      const { ok, data: up } = await api('/api/profile/image', { method: 'POST', body: fd });
      if (ok && up.success) {
        toast('Profile photo updated!', 'success');
        renderProfile();
      } else {
        toast(up.message || 'Upload failed', 'error');
      }
    };

    document.getElementById('profSaveBtn').onclick = async () => {
      const alertEl = document.getElementById('profAlert');
      const { ok, data: upd } = await api('/api/profile', {
        method: 'PUT',
        json: {
          username: document.getElementById('profUsername').value.trim(),
          email: document.getElementById('profEmail').value.trim(),
        },
      });
      if (!ok || !upd.success) {
        alertEl.innerHTML = `<div class="alert alert-error">${esc(upd.message || 'Update failed')}</div>`;
        return;
      }
      state.user = upd.data;
      toast('Profile updated successfully', 'success');
      updateChrome('profile');
      renderProfile();
    };

    document.getElementById('profEditGenresBtn').onclick = () => openGenreModal(renderProfile);

    document.getElementById('logoutBtn').onclick = async () => {
      await api('/api/auth/logout', { method: 'POST' });
      state.user = null;
      state.userGenres = [];
      state.token = '';
      localStorage.removeItem('inkverse_token');
      toast('Signed out of Inkverse', 'info');
      location.hash = '#/';
    };
  }

  // ---------- VIEW: AUTH (LOGIN / SIGNUP / FORGOT) ----------
  function renderAuth(mode = 'login') {
    updateChrome('');
    const root = document.getElementById('viewRoot');
    const isLogin = mode === 'login';
    const isSignup = mode === 'signup';
    const isForgot = mode === 'forgot';

    root.innerHTML = `
      <div class="auth-wrap">
        <div class="auth-art">
          <div>
            <div class="brand-text" style="font-size:1.75rem;">Ink<span>verse</span></div>
            <p class="muted" style="margin:8px 0 0;font-size:0.9rem;">Where every midnight draft finds its reader.</p>
          </div>
          <div class="auth-mosaic">
            <img src="/uploads/covers/default_cover2.png" alt="" />
            <img src="/uploads/covers/default_cover37.jpg" alt="" />
            <img src="/uploads/covers/default_cover20.jpg" alt="" />
            <img src="/uploads/covers/default_cover26.jpg" alt="" />
            <img src="/uploads/covers/default_cover34.jpg" alt="" />
            <img src="/uploads/covers/default_cover36.jpg" alt="" />
          </div>
          <div class="subtle" style="font-size:0.78rem;">Fantasy &middot; Thriller &middot; Romance &middot; Mystery &middot; Sci-Fi</div>
        </div>

        <div class="auth-form-pane">
          <h1 style="font-family:var(--font-serif);font-size:1.9rem;margin:0 0 6px;">
            ${isLogin ? 'Welcome back' : isSignup ? 'Create your account' : 'Reset password'}
          </h1>
          <p class="muted mb-4" style="font-size:0.88rem;">
            ${isLogin ? 'Sign in to continue reading and writing.' : isSignup ? 'Join Inkverse to save books, publish stories, and personalize your feed.' : 'Enter your registered email and choose a new password.'}
          </p>

          <div id="authAlert"></div>

          <form id="authForm">
            ${!isForgot ? `
              <div class="form-group">
                <label class="form-label" for="authUser">${isLogin ? 'Username or Email' : 'Username'}</label>
                <input class="form-input" id="authUser" required autocomplete="username" placeholder="${isLogin ? 'Kailash' : 'Choose a pen name'}" />
              </div>
            ` : ''}

            ${!isLogin ? `
              <div class="form-group">
                <label class="form-label" for="authEmail">Email Address</label>
                <input class="form-input" type="email" id="authEmail" required autocomplete="email" placeholder="you@example.com" />
              </div>
            ` : ''}

            ${isForgot ? `
              <div class="form-group">
                <label class="form-label" for="authResetToken">Reset Token <span class="subtle">(optional for step 1)</span></label>
                <input class="form-input" id="authResetToken" autocomplete="one-time-code" placeholder="Paste your 15-minute single-use token" />
              </div>
            ` : ''}

            <div class="form-group">
              <label class="form-label" for="authPass">${isForgot ? 'New Password <span class="subtle">(required with token)</span>' : 'Password'}</label>
              <input class="form-input" type="password" id="authPass" ${isForgot ? '' : 'required'} autocomplete="${isLogin ? 'current-password' : 'new-password'}" placeholder="••••••••" />
            </div>

            <button type="submit" class="btn btn-primary btn-lg w-full">
              ${isLogin ? 'Sign In' : isSignup ? 'Create Account' : 'Request / Reset Password'}
            </button>
          </form>

          <div class="flex items-center mt-4" style="justify-content:space-between;font-size:0.84rem;gap:10px;flex-wrap:wrap;">
            ${isLogin ? `
              <a href="#/forgot-password" class="muted">Forgot password?</a>
              <a href="#/signup" style="color:#ff7c8b;font-weight:600;">Create account &rarr;</a>
            ` : `
              <a href="#/login" style="color:#ff7c8b;font-weight:600;">&larr; Back to Sign In</a>
            `}
          </div>

          ${isLogin ? `
            <div class="demo-box">
              <span>Demo account: <strong>Kailash</strong> / <strong>123456</strong></span>
              <button type="button" class="btn btn-secondary btn-sm" id="fillDemoBtn">Fill Demo</button>
            </div>
          ` : ''}
        </div>
      </div>
    `;

    const fillBtn = document.getElementById('fillDemoBtn');
    if (fillBtn) {
      fillBtn.onclick = () => {
        document.getElementById('authUser').value = 'Kailash';
        document.getElementById('authPass').value = '123456';
      };
    }

    document.getElementById('authForm').onsubmit = async (e) => {
      e.preventDefault();
      const alertEl = document.getElementById('authAlert');
      alertEl.innerHTML = '';

      if (isForgot) {
        const emailVal = document.getElementById('authEmail').value.trim();
        const tokenVal = (document.getElementById('authResetToken')?.value || '').trim();
        const newPwVal = document.getElementById('authPass').value;

        // Step 1: Request reset token when no token provided
        if (!tokenVal && !newPwVal) {
          const { ok, data } = await api('/api/auth/request-reset', {
            method: 'POST',
            json: { email: emailVal },
          });
          if (!ok || !data.success) {
            alertEl.innerHTML = `<div class="alert alert-error">${esc(data.message || 'Could not request reset')}</div>`;
            return;
          }
          alertEl.innerHTML = `<div class="alert alert-success">${esc(data.message)}</div>`;
          return;
        }

        // Step 2: Verify token & update password
        const { ok, data } = await api('/api/auth/reset-password', {
          method: 'POST',
          json: {
            email: emailVal,
            reset_token: tokenVal,
            newPassword: newPwVal,
          },
        });
        if (!ok || !data.success) {
          alertEl.innerHTML = `<div class="alert alert-error">${esc(data.message || 'Reset failed')}</div>`;
          return;
        }
        toast('Password updated! You can now sign in.', 'success');
        location.hash = '#/login';
        return;
      }

      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';
      const payload = isLogin
        ? {
            username: document.getElementById('authUser').value.trim(),
            password: document.getElementById('authPass').value,
          }
        : {
            username: document.getElementById('authUser').value.trim(),
            email: document.getElementById('authEmail').value.trim(),
            password: document.getElementById('authPass').value,
          };

      const { ok, data } = await api(endpoint, { method: 'POST', json: payload });
      if (!ok || !data.success) {
        alertEl.innerHTML = `<div class="alert alert-error">${esc(data.message || 'Authentication failed')}</div>`;
        return;
      }

      state.token = data.token;
      state.user = data.user;
      state.userGenres = data.genres || [];
      localStorage.setItem('inkverse_token', data.token);
      toast(isLogin ? `Welcome back, ${data.user.username}!` : 'Welcome to Inkverse!', 'success');
      location.hash = '#/';

      if (isSignup) {
        setTimeout(() => openGenreModal(() => renderHome()), 180);
      }
    };
  }

  // ---------- ROUTER ----------
  function parseRoute() {
    const raw = (location.hash || '#/').slice(1);
    const [pathPart, qsPart] = raw.split('?');
    const query = Object.fromEntries(new URLSearchParams(qsPart || ''));
    const parts = pathPart.split('/').filter(Boolean);
    return { parts, query };
  }

  async function route() {
    if (state.cleanupReader) {
      state.cleanupReader();
      state.cleanupReader = null;
    }
    const { parts, query } = parseRoute();
    window.scrollTo({ top: 0, behavior: 'auto' });

    if (parts.length === 0) return renderHome();
    if (parts[0] === 'discover') return renderDiscover(query);
    if (parts[0] === 'story' && parts[1]) return renderStoryDetail(Number(parts[1]));
    if (parts[0] === 'read' && parts[1]) return renderReader(Number(parts[1]), Number(parts[2] || 1));
    if (parts[0] === 'library') return renderLibrary(query.tab || 'current');
    if (parts[0] === 'write' && parts[1] === 'chapters' && parts[2]) return renderChapterManager(Number(parts[2]));
    if (parts[0] === 'write') return renderWrite(query);
    if (parts[0] === 'profile') return renderProfile();
    if (parts[0] === 'login') return renderAuth('login');
    if (parts[0] === 'signup') return renderAuth('signup');
    if (parts[0] === 'forgot-password') return renderAuth('forgot');
    return renderHome();
  }

  async function init() {
    document.getElementById('globalSearchForm').onsubmit = (e) => {
      e.preventDefault();
      const q = document.getElementById('globalSearchInput').value.trim();
      state.discoverState.q = q;
      location.hash = q ? `#/discover?q=${encodeURIComponent(q)}` : '#/discover';
    };

    const [genresRes, meRes] = await Promise.all([
      api('/api/genres'),
      api('/api/auth/me'),
    ]);
    state.allGenres = (genresRes.data && genresRes.data.genres) || [];
    if (meRes.data && meRes.data.user) {
      state.user = meRes.data.user;
      state.userGenres = meRes.data.genres || [];
    } else {
      state.user = null;
      state.userGenres = [];
    }

    window.addEventListener('hashchange', route);
    route();
  }

  init();
})();
