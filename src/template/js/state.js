
  var dataEl = document.getElementById('contribdex-data');
  if (!dataEl) return;

  var state = JSON.parse(dataEl.textContent || '{}');
  var contributors = Object.values(state.contributors || {});
  var searchQuery = '';
  var rarityFilter = 'all';

  var SHARED_PALETTE = /* CONTRIBDEX_PALETTE */;
  var RARITY_RANK = { common: 1, holo: 2, prism: 3, apex: 4, gold: 5 };
  var RARITY_STAGE = {};
  var RARITY_PIPS = {};
  var RARITY_FRAME = {};
  var RARITY_LABEL = {};
  Object.keys(SHARED_PALETTE.rarities || {}).forEach(function (k) {
    var r = SHARED_PALETTE.rarities[k];
    RARITY_STAGE[k] = r.stageLabel;
    RARITY_PIPS[k] = r.pips;
    RARITY_FRAME[k] = r.frame;
    RARITY_LABEL[k] = r.label;
  });
  var ELEMENT_SYMBOL = {};
  var ELEMENT_ICON_PATH = {};
  var ELEMENT_LABEL = {};
  var ELEMENT_COLORS = {};
  var ELEMENT_WEAKNESS = {};
  var ELEMENT_RETREAT = {};
  Object.keys(SHARED_PALETTE.elements || {}).forEach(function (k) {
    var e = SHARED_PALETTE.elements[k];
    ELEMENT_SYMBOL[k] = e.symbol;
    ELEMENT_ICON_PATH[k] = e.iconPath || '';
    ELEMENT_LABEL[k] = e.label;
    ELEMENT_COLORS[k] = { a: e.bodyA, b: e.bodyB, ink: e.ink, orb: e.orb, orbInk: e.orbInk, artA: e.artA, artB: e.artB };
    ELEMENT_WEAKNESS[k] = e.weakness || 'fighting';
    ELEMENT_RETREAT[k] = e.retreat || 1;
  });

  var visibleItems = [];
  var activeIndex = -1;
  var activeContributor = null;
  var activeCard = null;
  var modalStageCleanup = null;
  var lastFocusedBeforeModal = null;

  var grid = document.getElementById('binder-grid');
  var gridStatus = document.getElementById('grid-status');
  var repoPill = document.getElementById('repo-pill');
  var repoNameEl = document.getElementById('repo-name');
  var repoTitleEl = document.getElementById('repo-title');
  var projectTaglineEl = document.getElementById('project-tagline');
  var projectDescEl = document.getElementById('project-description');
  var projectLinksEl = document.getElementById('project-links');
  var projectMetaEl = document.getElementById('project-meta');
  var repoSubtitle = document.getElementById('repo-subtitle');
  var navBrandTitle = document.querySelector('.nav-brand-title');
  var searchInput = document.getElementById('search-input');
  var searchKbd = document.getElementById('search-kbd');
  var themeToggleBtn = document.getElementById('theme-toggle');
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
  var flipCardBtn = document.getElementById('flip-card-btn');
  var gyroBtn = document.getElementById('gyro-btn');
  var toastRegion = document.getElementById('toast-region');

  // --- Theme Preset & Appearance Runtime (?preset=...&theme=light|dark&present=1) ---
  var queryParams = new URLSearchParams(window.location.search);
  if (queryParams.get('present') === '1') {
    document.documentElement.setAttribute('data-present', '1');
  }

  var siteConfig = state.site || {};
  var themeConfig = siteConfig.theme || {};
  var projectConfig = siteConfig.project || {};

  var VALID_PRESETS = { apple: 1, collector: 1, midnight: 1, emerald: 1, sunset: 1, mono: 1 };
  var requestedPreset = (queryParams.get('preset') || themeConfig.preset || 'apple').toLowerCase();
  var activePreset = VALID_PRESETS[requestedPreset] ? requestedPreset : 'apple';
  document.documentElement.setAttribute('data-preset', activePreset);

  if (themeConfig.accent && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(themeConfig.accent)) {
    var hex = themeConfig.accent.slice(1);
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var rgb = [0, 2, 4].map(function (idx) {
      var c = parseInt(hex.slice(idx, idx + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    var lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    var onAccent = lum > 0.34 ? '#09090b' : '#ffffff';
    document.documentElement.style.setProperty('--accent', themeConfig.accent);
    document.documentElement.style.setProperty('--accent-hover', themeConfig.accent);
    document.documentElement.style.setProperty('--accent-link', themeConfig.accent);
    document.documentElement.style.setProperty('--on-accent', onAccent);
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
  if (!initialTheme && (themeConfig.mode === 'light' || themeConfig.mode === 'dark')) {
    initialTheme = themeConfig.mode;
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
  var displayTitle = projectConfig.name || (state.repo ? state.repo.fullName : 'ContribDex');
  if (repoTitleEl) repoTitleEl.textContent = displayTitle;
  if (navBrandTitle) navBrandTitle.textContent = displayTitle;

  if (state.repo) {
    document.title = displayTitle + ' — ContribDex';
    if (repoPill && repoNameEl) {
      repoNameEl.textContent = state.repo.fullName;
      if (state.repo.url) repoPill.href = state.repo.url;
      repoPill.hidden = false;
    }
    if (repoSubtitle) {
      var countsText = contributors.length + ' contributor' + (contributors.length === 1 ? '' : 's') + ' · ' + totalCards + ' cards';
      repoSubtitle.textContent = displayTitle === state.repo.fullName ? countsText : state.repo.fullName + ' · ' + countsText;
    }
  }

  if (projectTaglineEl && projectConfig.tagline) {
    projectTaglineEl.textContent = projectConfig.tagline;
    projectTaglineEl.hidden = false;
  }

  var descText = projectConfig.description || (state.repo && state.repo.description ? state.repo.description : '');
  var hasAboutContent = false;
  if (projectDescEl && descText && descText !== projectConfig.tagline) {
    projectDescEl.textContent = descText;
    projectDescEl.hidden = false;
    hasAboutContent = true;
  }

  if (projectLinksEl) {
    var linksToRender = Array.isArray(projectConfig.links) && projectConfig.links.length > 0
      ? projectConfig.links.slice()
      : [];
    if (linksToRender.length === 0 && state.repo && state.repo.url) {
      linksToRender.push({ label: 'Repository', url: state.repo.url });
    }
    if (linksToRender.length > 0) {
      linksToRender.forEach(function (item, idx) {
        if (!item || !item.label || !item.url) return;
        var a = document.createElement('a');
        a.className = idx === 0 ? 'hero-link-btn hero-link-btn-primary' : 'hero-link-btn';
        a.href = item.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = item.label + ' ↗';
        projectLinksEl.appendChild(a);
      });
      projectLinksEl.hidden = false;
    }
  }

  if (projectMetaEl) {
    var pills = [];
    if (state.repo && state.repo.primaryLanguage) {
      pills.push({ text: state.repo.primaryLanguage, muted: false });
    }
    if (state.repo && state.repo.stars > 0) {
      pills.push({ text: '★ ' + state.repo.stars, muted: false });
    }
    if (state.repo && state.repo.latestRelease) {
      pills.push({ text: state.repo.latestRelease, muted: false });
    }
    if (Array.isArray(projectConfig.highlights)) {
      projectConfig.highlights.forEach(function (h) {
        if (typeof h === 'string' && h.trim()) {
          pills.push({ text: h.trim(), muted: true });
        }
      });
    }
    if (pills.length > 0) {
      pills.forEach(function (p) {
        var span = document.createElement('span');
        span.className = p.muted ? 'hero-pill hero-pill-muted' : 'hero-pill';
        span.textContent = p.text;
        projectMetaEl.appendChild(span);
      });
      projectMetaEl.hidden = false;
      hasAboutContent = true;
    }
  }

  var heroDetailsEl = document.getElementById('hero-details');
  if (heroDetailsEl && hasAboutContent) {
    heroDetailsEl.hidden = false;
    if (window.matchMedia && window.matchMedia('(min-width: 641px)').matches) {
      heroDetailsEl.open = true;
    }
  }

  function createElementIconSvg(type) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', '64%');
    svg.setAttribute('height', '64%');
    svg.setAttribute('fill', 'currentColor');
    svg.setAttribute('aria-hidden', 'true');
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', ELEMENT_ICON_PATH[type] || ELEMENT_ICON_PATH.colorless || 'M8 2l1.6 4.4L14 8l-4.4 1.6L8 14l-1.6-4.4L2 8l4.4-1.6L8 2z');
    svg.appendChild(path);
    return svg;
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

  // --- Apple HIG Scroll-Reactive Large Title (IntersectionObserver + Glass State) ---
  var heroTitleEl = document.getElementById('repo-title');
  document.documentElement.setAttribute('data-scrolled', 'false');
  document.documentElement.setAttribute('data-nav-glass', 'false');
  var syncNavGlass = function () {
    var y = window.scrollY || window.pageYOffset || 0;
    document.documentElement.setAttribute('data-nav-glass', y > 4 ? 'true' : 'false');
    if (y <= 4) {
      document.documentElement.setAttribute('data-scrolled', 'false');
    }
  };
  window.addEventListener('scroll', syncNavGlass, { passive: true });
  syncNavGlass();
  if (heroTitleEl && typeof IntersectionObserver !== 'undefined') {
    var titleObserver = new IntersectionObserver(
      function (entries) {
        if (!entries || !entries.length) return;
        var y = window.scrollY || window.pageYOffset || 0;
        var isScrolled = y > 4 && !entries[0].isIntersecting;
        document.documentElement.setAttribute('data-scrolled', isScrolled ? 'true' : 'false');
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
