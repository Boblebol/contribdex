
  var dataEl = document.getElementById('pokedex-data');
  if (!dataEl) return;

  var state = JSON.parse(dataEl.textContent || '{}');
  var contributors = Object.values(state.contributors || {});
  var showAllCards = false;
  var searchQuery = '';
  var rarityFilter = 'all';
  var sortModeIndex = 0;
  var SORT_MODES = [
    { key: 'score', label: 'Score' },
    { key: 'serial', label: '# Serial' },
    { key: 'rarity', label: 'Rarity' },
    { key: 'name', label: 'A–Z' },
  ];
  var RARITY_RANK = { common: 1, holo: 2, v: 3, vmax: 4, gold: 5 };
  var RARITY_STAGE = { common: 'BASIC', holo: 'STAGE 1', v: 'EX', vmax: 'VMAX', gold: 'GOLD' };
  var RARITY_PIPS = { common: '◆', holo: '◆◆', v: '★', vmax: '★★', gold: '👑' };
  var ELEMENT_SYMBOL = {
    grass: '♣',
    fire: '🔥',
    water: '💧',
    lightning: '⚡',
    psychic: '✦',
    fighting: '★',
    darkness: '☾',
    metal: '⚙',
    dragon: '❖',
    colorless: '◈',
  };
  var ELEMENT_LABEL = {
    grass: 'Grass',
    fire: 'Fire',
    water: 'Water',
    lightning: 'Lightning',
    psychic: 'Psychic',
    fighting: 'Fighting',
    darkness: 'Darkness',
    metal: 'Metal',
    dragon: 'Dragon',
    colorless: 'Colorless',
  };
  var ELEMENT_COLORS = {
    grass: { a: '#b8ea6f', b: '#6ab52f', ink: '#162909', orb: '#4cb848' },
    fire: { a: '#ff9c5c', b: '#d93f22', ink: '#240a04', orb: '#f97316' },
    water: { a: '#86deff', b: '#2589cc', ink: '#071e32', orb: '#38bdf8' },
    lightning: { a: '#fff26b', b: '#f0b60c', ink: '#2a2003', orb: '#facc15' },
    psychic: { a: '#dca0e6', b: '#924ca6', ink: '#240c2b', orb: '#a855f7' },
    fighting: { a: '#ebb162', b: '#b45b1a', ink: '#261104', orb: '#d97706' },
    darkness: { a: '#5f738a', b: '#263445', ink: '#f8fafc', orb: '#1e293b' },
    metal: { a: '#dce3ea', b: '#8b98a6', ink: '#141c24', orb: '#94a3b8' },
    dragon: { a: '#dfbe6f', b: '#8e7328', ink: '#241b05', orb: '#a16207' },
    colorless: { a: '#f8fafd', b: '#cfd7e3', ink: '#1b2230', orb: '#cbd5e1' },
  };
  var RARITY_FRAME = {
    common: '#cfd7e2',
    holo: '#93c5fd',
    v: '#c084fc',
    vmax: '#f43f5e',
    gold: '#eab308',
  };

  var visibleItems = [];
  var activeIndex = -1;
  var activeContributor = null;
  var activeCard = null;
  var modalStageCleanup = null;
  var lastFocusedBeforeModal = null;
  var rarityOpen = false;

  var grid = document.getElementById('binder-grid');
  var repoPill = document.getElementById('repo-pill');
  var repoNameEl = document.getElementById('repo-name');
  var repoSubtitle = document.getElementById('repo-subtitle');
  var cardCountEl = document.getElementById('card-count');
  var contribCountEl = document.getElementById('contrib-count');
  var searchInput = document.getElementById('search-input');
  var searchKbd = document.getElementById('search-kbd');
  var raritySelect = document.getElementById('rarity-filter');
  var rarityDrawer = document.getElementById('rarity-drawer');
  var rarityStrip = document.getElementById('rarity-strip');
  var toggleModeBtn = document.getElementById('toggle-mode');
  var themeToggleBtn = document.getElementById('theme-toggle');
  var segIndicator = document.getElementById('seg-indicator');
  var tabBinders = document.getElementById('tab-binders');
  var tabAll = document.getElementById('tab-all');
  var tabRarity = document.getElementById('tab-rarity');
  var sortFab = document.getElementById('sort-fab');
  var sortLabel = document.getElementById('sort-label');
  var helpBtn = document.getElementById('help-btn');
  var helpModal = document.getElementById('help-modal');
  var helpClose = document.getElementById('help-close');
  var modal = document.getElementById('card-modal');
  var modalStage = document.getElementById('modal-stage');
  var modalTitle = document.getElementById('modal-title');
  var modalSubtitle = document.getElementById('modal-subtitle');
  var lineageStrip = document.getElementById('lineage-strip');
  var profileLink = document.getElementById('profile-link');
  var copyLinkBtn = document.getElementById('copy-link-btn');
  var exportSvgBtn = document.getElementById('export-svg-btn');
  var gyroBtn = document.getElementById('gyro-btn');
  var toastRegion = document.getElementById('toast-region');

  // --- Theme & Presentation Runtime (?theme=light|dark&present=1) ---
  var queryParams = new URLSearchParams(window.location.search);
  if (queryParams.get('present') === '1') {
    document.documentElement.setAttribute('data-present', '1');
  }

  function applyTheme(theme) {
    var resolved = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', resolved);
    try {
      window.localStorage.setItem('contribdex-theme', resolved);
    } catch (_e) {}
  }

  var initialTheme = queryParams.get('theme');
  if (!initialTheme) {
    try {
      initialTheme = window.localStorage.getItem('contribdex-theme');
    } catch (_e) {}
  }
  if (!initialTheme && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    initialTheme = 'dark';
  }
  applyTheme(initialTheme || 'light');

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', function () {
      var current = document.documentElement.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  }

  var totalCards = contributors.reduce(function (acc, c) { return acc + c.cards.length; }, 0);
  if (contribCountEl) {
    contribCountEl.textContent = String(contributors.length);
  }
  if (state.repo) {
    document.title = 'ContribDex — ' + state.repo.fullName;
    if (repoPill && repoNameEl) {
      repoNameEl.textContent = state.repo.fullName;
      if (state.repo.url) repoPill.href = state.repo.url;
      repoPill.hidden = false;
    }
    if (repoSubtitle) {
      repoSubtitle.textContent = state.repo.fullName + ' · ' + contributors.length + ' contributors · ' + totalCards + ' cards';
    }
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function escapeXml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  if (searchKbd && typeof navigator !== 'undefined' && navigator.platform && !/Mac|iPhone|iPad|iPod/i.test(navigator.platform)) {
    searchKbd.textContent = 'Ctrl K';
  }

  // --- Apple HIG Scroll-Reactive Large Title (IntersectionObserver, 0 scroll jank) ---
  var heroTitleEl = document.getElementById('repo-title');
  document.documentElement.setAttribute('data-scrolled', 'false');
  if (heroTitleEl && typeof IntersectionObserver !== 'undefined') {
    var titleObserver = new IntersectionObserver(
      function (entries) {
        if (!entries || !entries.length) return;
        document.documentElement.setAttribute('data-scrolled', entries[0].isIntersecting ? 'false' : 'true');
      },
      { threshold: 0, rootMargin: '-52px 0px 0px 0px' }
    );
    titleObserver.observe(heroTitleEl);
  }



  function updateHash(params) {
    var sp = new URLSearchParams();
    Object.keys(params).forEach(function (k) {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') {
        sp.set(k, String(params[k]));
      }
    });
    var next = sp.toString();
    var url = window.location.pathname + window.location.search + (next ? '#' + next : '');
    try {
      window.history.replaceState(null, '', url);
    } catch (_e) {}
  }

