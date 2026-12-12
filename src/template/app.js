(function () {
  'use strict';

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

  function showToast(message) {
    if (!toastRegion) return;
    Array.prototype.forEach.call(toastRegion.children, function (prev) {
      prev.classList.add('is-leaving');
      setTimeout(function () {
        if (prev.parentNode === toastRegion) prev.remove();
      }, 220);
    });
    var item = el('div', 'toast-item');
    var check = el('span', 'toast-check', '✓');
    check.setAttribute('aria-hidden', 'true');
    item.appendChild(check);
    item.appendChild(el('span', '', message));
    toastRegion.appendChild(item);
    setTimeout(function () {
      item.classList.add('is-leaving');
      setTimeout(function () {
        if (item.parentNode === toastRegion) item.remove();
      }, 260);
    }, 1850);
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

  // --- Modern Web Guidance: Top-Layer Exit Animation Fallback (Safari/Firefox) ---
  var supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS || !window.CSS.supports || !window.CSS.supports('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    var probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return Boolean(window.CSS && window.CSS.supports && window.CSS.supports('overlay', 'auto') && canTransitionDisplay());
  }

  function closeDialogAnimated(dialogEl) {
    if (!dialogEl || !dialogEl.open) return;
    if (supportsTopLayerExit()) {
      dialogEl.close();
      return;
    }
    if (dialogEl.hasAttribute('data-closing')) return;
    dialogEl.setAttribute('data-closing', '');
    var anims = typeof dialogEl.getAnimations === 'function' ? dialogEl.getAnimations({ subtree: true }) : [];
    if (!anims.length) {
      dialogEl.removeAttribute('data-closing');
      dialogEl.close();
      return;
    }
    Promise.race([
      Promise.allSettled(anims.map(function (a) { return a.finished; })),
      new Promise(function (r) { setTimeout(r, 420); }),
    ]).then(function () {
      if (!dialogEl.hasAttribute('data-closing')) return;
      dialogEl.removeAttribute('data-closing');
      if (dialogEl.open) dialogEl.close();
    });
  }

  function wireSheetDragToDismiss(dialogEl) {
    if (!dialogEl) return;
    var grabber = dialogEl.querySelector('.sheet-grabber');
    var header = dialogEl.querySelector('.modal-header');
    var handles = [grabber, header].filter(Boolean);
    var startY = 0;
    var startTime = 0;
    var deltaY = 0;
    var dragging = false;

    function onStart(e) {
      if (window.innerWidth > 600) return;
      if (e.target && e.target.closest && e.target.closest('button, a')) return;
      dragging = true;
      startY = e.touches ? e.touches[0].clientY : e.clientY;
      startTime = performance.now();
      deltaY = 0;
      dialogEl.classList.add('is-dragging');
    }

    function onMove(e) {
      if (!dragging) return;
      var clientY = e.touches ? e.touches[0].clientY : e.clientY;
      var raw = clientY - startY;
      deltaY = raw < 0 ? raw * 0.18 : raw;
      dialogEl.style.transform = 'translateY(' + deltaY.toFixed(1) + 'px)';
    }

    function onEnd() {
      if (!dragging) return;
      dragging = false;
      dialogEl.classList.remove('is-dragging');
      var elapsed = Math.max(1, performance.now() - startTime);
      var velocity = deltaY / elapsed;
      dialogEl.style.transform = '';
      if (deltaY > 110 || velocity > 0.55) {
        closeDialogAnimated(dialogEl);
      }
    }

    handles.forEach(function (h) {
      h.addEventListener('touchstart', onStart, { passive: true });
      h.addEventListener('pointerdown', onStart);
    });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
  }

  function wireDialogDismiss(dialogEl) {
    if (!dialogEl) return;
    wireSheetDragToDismiss(dialogEl);
    dialogEl.addEventListener('cancel', function (e) {
      e.preventDefault();
      closeDialogAnimated(dialogEl);
    });
    // Light-dismiss fallback for Safari (browsers without HTMLDialogElement.prototype.closedBy)
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialogEl.addEventListener('click', function (e) {
        if (e.target !== dialogEl) return;
        var rect = dialogEl.getBoundingClientRect();
        var inside = (
          rect.top <= e.clientY &&
          e.clientY <= rect.top + rect.height &&
          rect.left <= e.clientX &&
          e.clientX <= rect.left + rect.width
        );
        if (!inside) closeDialogAnimated(dialogEl);
      });
    }
  }

  // --- Interactive 3D Holo Engine ---
  function applyHoloCoords(cardEl, nx, ny, maxTilt) {
    var x = Math.max(0, Math.min(1, nx));
    var y = Math.max(0, Math.min(1, ny));
    var dx = x - 0.5;
    var dy = y - 0.5;
    var hyp = Math.min(1, Math.sqrt(dx * dx + dy * dy) * 2);
    var rx = ((-dy) * maxTilt * 2).toFixed(2) + 'deg';
    var ry = (dx * maxTilt * 2).toFixed(2) + 'deg';
    var posx = (50 + dx * 60).toFixed(1) + '%';
    var posy = (50 + dy * 60).toFixed(1) + '%';
    var angle = (125 + dx * 45 - dy * 25).toFixed(1) + 'deg';

    cardEl.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
    cardEl.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    cardEl.style.setProperty('--posx', posx);
    cardEl.style.setProperty('--posy', posy);
    cardEl.style.setProperty('--hyp', hyp.toFixed(3));
    cardEl.style.setProperty('--angle', angle);
    cardEl.style.setProperty('--rx', rx);
    cardEl.style.setProperty('--ry', ry);
    cardEl.style.setProperty('--o', '1');
  }

  function resetHoloCoords(cardEl, isForeground) {
    cardEl.style.setProperty('--mx', '50%');
    cardEl.style.setProperty('--my', '50%');
    cardEl.style.setProperty('--posx', '50%');
    cardEl.style.setProperty('--posy', '50%');
    cardEl.style.setProperty('--hyp', '0');
    cardEl.style.setProperty('--angle', '130deg');
    cardEl.style.setProperty('--rx', '0deg');
    cardEl.style.setProperty('--ry', '0deg');
    cardEl.style.setProperty('--o', isForeground ? '0.45' : '0');
    cardEl.classList.remove('is-active', 'is-interacting');
  }

  function bindTilt(cardEl, opts) {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return null;

    var options = opts || {};
    var maxTilt = options.maxTilt || 14;
    var isForeground = Boolean(options.foreground);
    var target = options.stageEl || cardEl;
    var demoRaf = 0;

    function cancelDemo() {
      if (demoRaf) {
        cancelAnimationFrame(demoRaf);
        demoRaf = 0;
      }
    }

    function updateFromClient(clientX, clientY) {
      cancelDemo();
      var rect = cardEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = (clientX - rect.left) / rect.width;
      var ny = (clientY - rect.top) / rect.height;
      cardEl.classList.add('is-active', 'is-interacting');
      applyHoloCoords(cardEl, nx, ny, maxTilt);
    }

    function onPointerMove(e) {
      updateFromClient(e.clientX, e.clientY);
    }

    function onPointerDown(e) {
      if (isForeground) {
        updateFromClient(e.clientX, e.clientY);
      }
    }

    function onTouchMove(e) {
      if (!isForeground || !e.touches || !e.touches.length) return;
      e.preventDefault();
      updateFromClient(e.touches[0].clientX, e.touches[0].clientY);
    }

    function onReset() {
      cancelDemo();
      resetHoloCoords(cardEl, isForeground);
    }

    target.addEventListener('pointermove', onPointerMove);
    target.addEventListener('pointerdown', onPointerDown);
    target.addEventListener('pointerleave', onReset);
    target.addEventListener('pointercancel', onReset);
    if (isForeground) {
      target.addEventListener('pointerup', onReset);
      cardEl.addEventListener('touchmove', onTouchMove, { passive: false });
      cardEl.addEventListener('touchend', onReset);

      var start = performance.now();
      var duration = 1100;
      var step = function (now) {
        var t = (now - start) / duration;
        if (t >= 1) {
          demoRaf = 0;
          resetHoloCoords(cardEl, true);
          return;
        }
        var ease = Math.sin(t * Math.PI);
        var nx = 0.5 + Math.sin(t * Math.PI * 2) * 0.24 * ease;
        var ny = 0.5 + Math.cos(t * Math.PI * 2) * 0.16 * ease;
        cardEl.classList.add('is-active');
        applyHoloCoords(cardEl, nx, ny, maxTilt * 0.52);
        demoRaf = requestAnimationFrame(step);
      };
      demoRaf = requestAnimationFrame(step);
    }

    return function cleanup() {
      cancelDemo();
      target.removeEventListener('pointermove', onPointerMove);
      target.removeEventListener('pointerdown', onPointerDown);
      target.removeEventListener('pointerleave', onReset);
      target.removeEventListener('pointercancel', onReset);
      if (isForeground) {
        target.removeEventListener('pointerup', onReset);
        cardEl.removeEventListener('touchmove', onTouchMove);
        cardEl.removeEventListener('touchend', onReset);
      }
    };
  }

  function buildCardElement(contributor, card, opts) {
    var options = opts || {};
    var cardEl = el('article', 'pkmn-card' + (options.foreground ? ' is-foreground' : ''));
    cardEl.setAttribute('data-rarity', card.rarity);
    cardEl.setAttribute('data-type', card.type);
    cardEl.setAttribute('tabindex', '0');
    cardEl.setAttribute('aria-label', (contributor.name || contributor.login) + ', ' + (RARITY_STAGE[card.rarity] || card.rarity) + ', ' + card.hp + ' HP');

    cardEl.appendChild(el('div', 'card-shine'));
    cardEl.appendChild(el('div', 'card-sparkle'));
    cardEl.appendChild(el('div', 'card-glare'));

    var inner = el('div', 'card-inner');

    var head = el('div', 'card-head');
    var titleGroup = el('div', 'card-title-group');
    titleGroup.appendChild(el('span', 'stage-pill', RARITY_STAGE[card.rarity] || 'BASIC'));
    titleGroup.appendChild(el('span', 'card-name', contributor.name || contributor.login));
    head.appendChild(titleGroup);

    var hpGroup = el('div', 'card-hp-group');
    hpGroup.appendChild(el('span', 'card-hp-label', 'HP'));
    hpGroup.appendChild(el('span', 'card-hp', card.hp));
    hpGroup.appendChild(el('span', 'energy-orb', ELEMENT_SYMBOL[card.type] || '◈'));
    head.appendChild(hpGroup);
    inner.appendChild(head);

    var artFrame = el('div', 'card-art-frame');
    var art = el('div', 'card-art');
    var fallback = el('div', 'avatar-fallback', (contributor.login || '?').slice(0, 2).toUpperCase());
    if (contributor.avatarUrl) {
      var img = document.createElement('img');
      img.src = contributor.avatarUrl;
      img.alt = contributor.login;
      img.width = 96;
      img.height = 96;
      img.loading = 'lazy';
      img.onerror = function () {
        img.replaceWith(fallback);
      };
      art.appendChild(img);
    } else {
      art.appendChild(fallback);
    }
    artFrame.appendChild(art);
    inner.appendChild(artFrame);

    var serialStr = 'NO.' + String(card.serial).padStart(3, '0');
    var typeName = ELEMENT_LABEL[card.type] || 'Colorless';
    inner.appendChild(
      el('div', 'card-caption-bar', serialStr + ' · ' + typeName + ' · ' + card.scoreAtUnlock + ' pts')
    );

    var attacks = el('div', 'card-attacks');
    (card.attacks || []).forEach(function (atk) {
      var row = el('div', 'attack-row');
      var costWrap = el('div', 'attack-cost');
      var costCount = Math.max(1, Math.min(4, Number(atk.cost) || 1));
      for (var i = 0; i < costCount; i++) {
        costWrap.appendChild(el('span', 'cost-orb'));
      }
      row.appendChild(costWrap);

      var info = el('div', 'attack-info');
      info.appendChild(el('div', 'attack-title', atk.name));
      info.appendChild(el('div', 'attack-meta', atk.metric));
      row.appendChild(info);

      row.appendChild(el('span', 'attack-dmg', atk.damage));
      attacks.appendChild(row);
    });
    inner.appendChild(attacks);

    var foot = el('div', 'card-foot');
    foot.appendChild(el('span', '', '#' + String(card.serial).padStart(3, '0') + ' · ' + (card.releaseTag || 'main')));
    foot.appendChild(el('span', 'rarity-pips', RARITY_PIPS[card.rarity] || '◆'));
    inner.appendChild(foot);

    cardEl.appendChild(inner);
    if (!options.skipBindTilt) {
      bindTilt(cardEl, { maxTilt: 14, foreground: false });
    }
    return cardEl;
  }

  function buildStandaloneCardSvg(contributor, card) {
    var border = RARITY_FRAME[card.rarity] || '#cfd7e2';
    var palette = ELEMENT_COLORS[card.type] || ELEMENT_COLORS.colorless;
    var isFullArt = card.rarity === 'v' || card.rarity === 'vmax' || card.rarity === 'gold';
    var bgA = card.rarity === 'gold' ? '#b48212' : isFullArt ? palette.orb : palette.a;
    var bgB = card.rarity === 'gold' ? '#3f2804' : isFullArt ? '#0f172a' : palette.b;
    var ink = isFullArt ? '#ffffff' : palette.ink;
    var name = escapeXml((contributor.name || contributor.login).slice(0, 20));
    var initials = escapeXml((contributor.login || '?').slice(0, 2).toUpperCase());
    var serial = '#' + String(card.serial).padStart(3, '0');
    var stage = RARITY_STAGE[card.rarity] || 'BASIC';
    var sym = ELEMENT_SYMBOL[card.type] || '◈';
    var atk1 = (card.attacks && card.attacks[0]) || { name: 'Commit', metric: '', damage: 10 };
    var atk2 = (card.attacks && card.attacks[1]) || { name: 'Merge', metric: '', damage: 20 };

    return [
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="448" viewBox="0 0 320 448">',
      '  <defs>',
      '    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + bgA + '"/><stop offset="100%" stop-color="' + bgB + '"/></linearGradient>',
      '  </defs>',
      '  <rect x="4" y="4" width="312" height="440" rx="18" fill="' + border + '"/>',
      '  <rect x="14" y="14" width="292" height="420" rx="12" fill="url(#bg)"/>',
      '  <rect x="24" y="24" width="54" height="18" rx="9" fill="#ffffff" fill-opacity="0.9"/>',
      '  <text x="51" y="36.5" text-anchor="middle" fill="#1e293b" font-family="system-ui,sans-serif" font-size="10" font-weight="900">' + stage + '</text>',
      '  <text x="86" y="39" fill="' + ink + '" font-family="system-ui,sans-serif" font-size="17" font-weight="900">' + name + '</text>',
      '  <text x="268" y="39" text-anchor="end" fill="' + ink + '" font-family="system-ui,sans-serif" font-size="15" font-weight="900">HP ' + card.hp + '</text>',
      '  <circle cx="284" cy="34" r="10" fill="' + palette.orb + '" stroke="#ffffff" stroke-width="1.5"/>',
      '  <text x="284" y="38" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-size="11" font-weight="900">' + sym + '</text>',
      '  <rect x="24" y="54" width="272" height="162" rx="8" fill="#0f172a" stroke="#e2e8f0" stroke-width="3"/>',
      '  <circle cx="160" cy="135" r="46" fill="' + palette.orb + '" stroke="#ffffff" stroke-width="3"/>',
      '  <text x="160" y="147" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-size="30" font-weight="900">' + initials + '</text>',
      '  <text x="26" y="260" fill="' + ink + '" font-family="system-ui,sans-serif" font-size="15" font-weight="800">' + escapeXml(atk1.name) + '</text>',
      '  <text x="26" y="278" fill="' + ink + '" fill-opacity="0.72" font-family="system-ui,sans-serif" font-size="11">' + escapeXml(atk1.metric) + '</text>',
      '  <text x="294" y="266" text-anchor="end" fill="' + ink + '" font-family="system-ui,sans-serif" font-size="18" font-weight="900">' + atk1.damage + '</text>',
      '  <line x1="26" y1="296" x2="294" y2="296" stroke="' + ink + '" stroke-opacity="0.2"/>',
      '  <text x="26" y="326" fill="' + ink + '" font-family="system-ui,sans-serif" font-size="15" font-weight="800">' + escapeXml(atk2.name) + '</text>',
      '  <text x="26" y="344" fill="' + ink + '" fill-opacity="0.72" font-family="system-ui,sans-serif" font-size="11">' + escapeXml(atk2.metric) + '</text>',
      '  <text x="294" y="332" text-anchor="end" fill="' + ink + '" font-family="system-ui,sans-serif" font-size="18" font-weight="900">' + atk2.damage + '</text>',
      '  <text x="26" y="418" fill="' + ink + '" fill-opacity="0.75" font-family="system-ui,sans-serif" font-size="11" font-weight="700">' + serial + ' · ' + escapeXml(card.rarity.toUpperCase()) + '</text>',
      '  <text x="294" y="418" text-anchor="end" fill="' + ink + '" font-family="system-ui,sans-serif" font-size="12" font-weight="800">' + (RARITY_PIPS[card.rarity] || '◆') + '</text>',
      '</svg>',
    ].join('\n');
  }

  function openModal(index, slideDir) {
    if (index < 0 || index >= visibleItems.length) return;
    if (!modal.open) {
      lastFocusedBeforeModal = document.activeElement;
    }
    activeIndex = index;
    var item = visibleItems[index];
    renderModalCard(item.contributor, item.card, slideDir || 0);
    modal.removeAttribute('data-closing');
    if (typeof modal.showModal === 'function' && !modal.open) {
      modal.showModal();
    }
  }

  function renderModalCard(contributor, card, slideDir) {
    activeContributor = contributor;
    activeCard = card;
    modalStage.textContent = '';
    lineageStrip.textContent = '';
    modalTitle.textContent = (contributor.name || contributor.login) + ' · #' + String(card.serial).padStart(3, '0');
    if (modalSubtitle) {
      modalSubtitle.textContent = (RARITY_STAGE[card.rarity] || card.rarity.toUpperCase()) + ' · ' + contributor.currentScore + ' pts · ' + contributor.cards.length + ' card(s)';
    }

    updateHash({ card: contributor.login, serial: card.serial });

    if (modalStageCleanup) {
      modalStageCleanup();
      modalStageCleanup = null;
    }
    modalStage.setAttribute('data-type', card.type);
    modalStage.setAttribute('data-rarity', card.rarity);

    var bigCard = buildCardElement(contributor, card, { foreground: true, skipBindTilt: true });
    if (slideDir) {
      bigCard.style.setProperty('--slide-x', (slideDir > 0 ? 22 : -22) + 'px');
    }
    modalStage.appendChild(bigCard);
    modalStageCleanup = bindTilt(bigCard, { maxTilt: 24, foreground: true, stageEl: modalStage });

    if (contributor.profileUrl) {
      profileLink.href = contributor.profileUrl;
      profileLink.hidden = false;
    } else {
      profileLink.hidden = true;
    }

    contributor.cards.forEach(function (c) {
      var btn = el('button', 'lineage-btn', '#' + String(c.serial).padStart(3, '0') + ' ' + (RARITY_STAGE[c.rarity] || c.rarity.toUpperCase()));
      btn.type = 'button';
      if (c.serial === card.serial) btn.setAttribute('aria-current', 'true');
      btn.addEventListener('click', function () {
        var dir = c.serial > card.serial ? 1 : c.serial < card.serial ? -1 : 0;
        renderModalCard(contributor, c, dir);
      });
      lineageStrip.appendChild(btn);
    });
  }

  function syncTabsAndSwitch() {
    if (toggleModeBtn) {
      toggleModeBtn.setAttribute('aria-pressed', String(showAllCards));
    }
    if (rarityDrawer) {
      rarityDrawer.setAttribute('data-open', String(rarityOpen));
    }
    if (tabBinders && tabAll) {
      var activeIdx = rarityOpen ? 2 : showAllCards ? 1 : 0;
      var tabs = [tabBinders, tabAll, tabRarity].filter(Boolean);
      tabs.forEach(function (t, i) {
        var selected = i === activeIdx;
        t.setAttribute('aria-selected', String(selected));
        t.setAttribute('tabindex', selected ? '0' : '-1');
      });
      if (segIndicator) {
        segIndicator.style.transform = 'translateX(' + (activeIdx * 100) + '%)';
      }
    }
  }

  function sortItems(items) {
    var mode = SORT_MODES[sortModeIndex].key;
    return items.slice().sort(function (a, b) {
      if (mode === 'serial') return a.card.serial - b.card.serial;
      if (mode === 'rarity') {
        var diff = (RARITY_RANK[b.card.rarity] || 0) - (RARITY_RANK[a.card.rarity] || 0);
        return diff !== 0 ? diff : b.contributor.currentScore - a.contributor.currentScore;
      }
      if (mode === 'name') {
        return (a.contributor.name || a.contributor.login).localeCompare(b.contributor.name || b.contributor.login);
      }
      return b.contributor.currentScore - a.contributor.currentScore || b.card.serial - a.card.serial;
    });
  }

  function renderGrid() {
    grid.textContent = '';
    visibleItems = [];

    contributors.forEach(function (c) {
      var q = searchQuery.trim().toLowerCase();
      if (q && c.login.toLowerCase().indexOf(q) === -1 && (c.name || '').toLowerCase().indexOf(q) === -1) {
        return;
      }

      var cardsToShow = showAllCards ? c.cards : [c.cards[c.cards.length - 1]];
      cardsToShow.forEach(function (card) {
        if (!card) return;
        if (rarityFilter !== 'all' && card.rarity !== rarityFilter) return;
        visibleItems.push({ contributor: c, card: card });
      });
    });

    visibleItems = sortItems(visibleItems);
    if (cardCountEl) {
      cardCountEl.textContent = String(visibleItems.length);
    }

    if (visibleItems.length === 0) {
      grid.appendChild(el('div', 'empty-state', 'No cards match this filter. Try clearing the search or selecting All rarities.'));
      return;
    }

    visibleItems.forEach(function (item, idx) {
      var slot = el('div', 'card-slot');
      slot.setAttribute('data-type', item.card.type);
      slot.style.setProperty('--enter-delay', Math.min(idx, 10) * 22 + 'ms');

      var frameWrap = el('div', 'card-frame-wrap');
      var cardEl = buildCardElement(item.contributor, item.card);
      cardEl.addEventListener('click', function () { openModal(idx); });
      cardEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModal(idx);
        }
      });
      frameWrap.appendChild(cardEl);

      var countValue = showAllCards ? 1 : item.contributor.cards.length;
      frameWrap.appendChild(el('span', 'card-count-tab', String(countValue)));
      slot.appendChild(frameWrap);

      var label = '@' + item.contributor.login;
      if (item.contributor.profileUrl) {
        var link = document.createElement('a');
        link.className = 'card-profile-link';
        link.href = item.contributor.profileUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = label + ' ↗';
        link.title = 'Open ' + (item.contributor.name || item.contributor.login) + ' profile';
        slot.appendChild(link);
      } else {
        slot.appendChild(el('span', 'card-profile-link is-static', label));
      }

      grid.appendChild(slot);
    });
  }

  function setRarityFilter(value) {
    rarityFilter = value || 'all';
    if (raritySelect) raritySelect.value = rarityFilter;
    document.querySelectorAll('.rarity-chip').forEach(function (chip) {
      chip.setAttribute('aria-pressed', String(chip.getAttribute('data-rarity') === rarityFilter));
    });
    renderGrid();
  }

  function applyHashRoute() {
    var raw = (window.location.hash || '').replace(/^#/, '');
    if (!raw) return;
    var sp = new URLSearchParams(raw);
    if (sp.get('rarity')) {
      setRarityFilter(sp.get('rarity'));
    }
    if (sp.get('q') && searchInput) {
      searchQuery = sp.get('q');
      searchInput.value = searchQuery;
    }
    renderGrid();

    var targetLogin = sp.get('card') || sp.get('focus');
    if (targetLogin) {
      var targetSerial = sp.get('serial') ? Number(sp.get('serial')) : null;
      var foundIdx = visibleItems.findIndex(function (it) {
        return it.contributor.login.toLowerCase() === targetLogin.toLowerCase();
      });
      if (foundIdx !== -1) {
        openModal(foundIdx);
        if (targetSerial) {
          var exact = visibleItems[foundIdx].contributor.cards.find(function (c) { return c.serial === targetSerial; });
          if (exact) renderModalCard(visibleItems[foundIdx].contributor, exact);
        }
      }
    }
  }

  // --- Controls Wiring ---
  var segTabs = [tabBinders, tabAll, tabRarity].filter(Boolean);
  segTabs.forEach(function (tab, i) {
    tab.addEventListener('keydown', function (e) {
      var nextIdx = -1;
      if (e.key === 'ArrowRight') nextIdx = (i + 1) % segTabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (i - 1 + segTabs.length) % segTabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = segTabs.length - 1;
      if (nextIdx !== -1) {
        e.preventDefault();
        segTabs[nextIdx].focus();
        segTabs[nextIdx].click();
      }
    });
  });

  if (tabBinders) {
    tabBinders.addEventListener('click', function () {
      showAllCards = false;
      rarityOpen = false;
      syncTabsAndSwitch();
      renderGrid();
    });
  }

  if (tabAll) {
    tabAll.addEventListener('click', function () {
      showAllCards = true;
      rarityOpen = false;
      syncTabsAndSwitch();
      renderGrid();
    });
  }

  if (tabRarity) {
    tabRarity.addEventListener('click', function () {
      rarityOpen = !rarityOpen;
      syncTabsAndSwitch();
    });
  }

  if (toggleModeBtn) {
    toggleModeBtn.addEventListener('click', function () {
      showAllCards = !showAllCards;
      syncTabsAndSwitch();
      renderGrid();
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', function (e) {
      searchQuery = e.target.value || '';
      renderGrid();
    });
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (searchInput.value) {
          searchInput.value = '';
          searchQuery = '';
          renderGrid();
        }
        searchInput.blur();
      }
    });
  }

  if (raritySelect) {
    raritySelect.addEventListener('change', function (e) {
      setRarityFilter(e.target.value || 'all');
    });
  }

  document.querySelectorAll('.rarity-chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      setRarityFilter(chip.getAttribute('data-rarity') || 'all');
    });
  });

  if (sortFab && sortLabel) {
    sortFab.addEventListener('click', function () {
      sortModeIndex = (sortModeIndex + 1) % SORT_MODES.length;
      sortLabel.textContent = SORT_MODES[sortModeIndex].label;
      renderGrid();
    });
  }

  if (helpBtn && helpModal) {
    helpBtn.addEventListener('click', function () {
      helpModal.removeAttribute('data-closing');
      if (typeof helpModal.showModal === 'function') helpModal.showModal();
    });
  }

  if (helpClose && helpModal) {
    helpClose.addEventListener('click', function () { closeDialogAnimated(helpModal); });
  }

  document.getElementById('modal-close').addEventListener('click', function () {
    closeDialogAnimated(modal);
  });

  modal.addEventListener('close', function () {
    if (modalStageCleanup) {
      modalStageCleanup();
      modalStageCleanup = null;
    }
    updateHash({});
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
      try { lastFocusedBeforeModal.focus(); } catch (_e) {}
      lastFocusedBeforeModal = null;
    }
  });

  wireDialogDismiss(modal);
  wireDialogDismiss(helpModal);

  document.getElementById('nav-prev').addEventListener('click', function () {
    if (visibleItems.length) openModal((activeIndex - 1 + visibleItems.length) % visibleItems.length, -1);
  });
  document.getElementById('nav-next').addEventListener('click', function () {
    if (visibleItems.length) openModal((activeIndex + 1) % visibleItems.length, 1);
  });

  if (copyLinkBtn) {
    copyLinkBtn.addEventListener('click', function () {
      var url = window.location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          showToast('Link copied to clipboard');
        }).catch(function () {});
      }
    });
  }

  if (exportSvgBtn) {
    exportSvgBtn.addEventListener('click', function () {
      if (!activeContributor || !activeCard) return;
      var svg = buildStandaloneCardSvg(activeContributor, activeCard);
      var blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = activeContributor.login + '-' + String(activeCard.serial).padStart(3, '0') + '.svg';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast('SVG card exported');
    });
  }

  // Keyboard shortcuts: Cmd+K / Ctrl+K / "/" for search; Left/Right inside modal
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      if (searchInput && !modal.open) {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      }
      return;
    }
    if (e.key === '/' && document.activeElement !== searchInput && !modal.open && !(helpModal && helpModal.open)) {
      if (searchInput) {
        e.preventDefault();
        searchInput.focus();
      }
      return;
    }
    if (!modal.open) return;
    if (e.key === 'ArrowLeft' && visibleItems.length) openModal((activeIndex - 1 + visibleItems.length) % visibleItems.length, -1);
    if (e.key === 'ArrowRight' && visibleItems.length) openModal((activeIndex + 1) % visibleItems.length, 1);
  });

  if (window.DeviceOrientationEvent) {
    gyroBtn.hidden = false;
    gyroBtn.addEventListener('click', function () {
      var req = window.DeviceOrientationEvent.requestPermission;
      var startGyro = function () {
        window.addEventListener('deviceorientation', function (ev) {
          var card = modalStage.querySelector('.pkmn-card');
          if (!card || ev.gamma === null || ev.beta === null) return;
          var nx = Math.max(0, Math.min(1, 0.5 + ev.gamma / 50));
          var ny = Math.max(0, Math.min(1, 0.5 + (ev.beta - 45) / 50));
          card.classList.add('is-active', 'is-interacting');
          applyHoloCoords(card, nx, ny, 22);
        });
        gyroBtn.disabled = true;
        showToast('Gyroscope enabled');
      };
      if (typeof req === 'function') {
        req().then(function (res) { if (res === 'granted') startGyro(); }).catch(function () {});
      } else {
        startGyro();
      }
    });
  }

  syncTabsAndSwitch();
  renderGrid();
  applyHashRoute();
  window.addEventListener('hashchange', applyHashRoute);
})();
