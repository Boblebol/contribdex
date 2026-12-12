(function () {
  'use strict';

  var dataEl = document.getElementById('pokedex-data');
  if (!dataEl) return;

  var state = JSON.parse(dataEl.textContent || '{}');
  var contributors = Object.values(state.contributors || {});
  var showAllCards = false;
  var searchQuery = '';
  var rarityFilter = 'all';
  var visibleItems = [];
  var activeIndex = -1;
  var activeContributor = null;
  var activeCard = null;

  var RARITY_HEX = {
    common: '#94a3b8',
    holo: '#3b82f6',
    v: '#a855f7',
    vmax: '#f43f5e',
    gold: '#eab308',
  };

  var grid = document.getElementById('binder-grid');
  var repoTitle = document.getElementById('repo-title');
  var repoSubtitle = document.getElementById('repo-subtitle');
  var searchInput = document.getElementById('search-input');
  var raritySelect = document.getElementById('rarity-filter');
  var toggleModeBtn = document.getElementById('toggle-mode');
  var themeToggleBtn = document.getElementById('theme-toggle');
  var modal = document.getElementById('card-modal');
  var modalStage = document.getElementById('modal-stage');
  var modalTitle = document.getElementById('modal-title');
  var lineageStrip = document.getElementById('lineage-strip');
  var profileLink = document.getElementById('profile-link');
  var copyLinkBtn = document.getElementById('copy-link-btn');
  var exportSvgBtn = document.getElementById('export-svg-btn');
  var gyroBtn = document.getElementById('gyro-btn');

  // --- Theme & Presentation Runtime (?theme=dark|light&present=1) ---
  var queryParams = new URLSearchParams(window.location.search);
  if (queryParams.get('present') === '1') {
    document.documentElement.setAttribute('data-present', '1');
  }

  function applyTheme(theme) {
    var resolved = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', resolved);
    if (themeToggleBtn) {
      themeToggleBtn.textContent = resolved === 'dark' ? '☀️ Clair' : '🌙 Sombre';
    }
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
  if (!initialTheme && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    initialTheme = 'light';
  }
  applyTheme(initialTheme || 'dark');

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', function () {
      var current = document.documentElement.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  }

  if (state.repo) {
    repoTitle.textContent = 'ContribDex · ' + state.repo.fullName;
    var totalCards = contributors.reduce(function (acc, c) { return acc + c.cards.length; }, 0);
    repoSubtitle.textContent = contributors.length + ' contributeurs · ' + totalCards + ' cartes débloquées';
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

  function bindTilt(cardEl) {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    function updatePointer(clientX, clientY) {
      var rect = cardEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      var y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      var rx = ((0.5 - y) * 18).toFixed(2) + 'deg';
      var ry = ((x - 0.5) * 18).toFixed(2) + 'deg';
      cardEl.style.setProperty('--pointer-x', (x * 100).toFixed(1) + '%');
      cardEl.style.setProperty('--pointer-y', (y * 100).toFixed(1) + '%');
      cardEl.style.setProperty('--rx', rx);
      cardEl.style.setProperty('--ry', ry);
      cardEl.classList.add('is-active');
    }

    function resetPointer() {
      cardEl.style.setProperty('--rx', '0deg');
      cardEl.style.setProperty('--ry', '0deg');
      cardEl.classList.remove('is-active');
    }

    cardEl.addEventListener('pointermove', function (e) { updatePointer(e.clientX, e.clientY); });
    cardEl.addEventListener('pointerleave', resetPointer);
  }

  function buildCardElement(contributor, card) {
    var cardEl = el('article', 'pkmn-card');
    cardEl.setAttribute('data-rarity', card.rarity);
    cardEl.setAttribute('data-type', card.type);
    cardEl.setAttribute('tabindex', '0');

    cardEl.appendChild(el('div', 'card-shine'));
    cardEl.appendChild(el('div', 'card-glare'));

    var head = el('div', 'card-head');
    head.appendChild(el('span', 'card-name', contributor.name || contributor.login));
    head.appendChild(el('span', 'card-hp', 'PV ' + card.hp));
    cardEl.appendChild(head);

    var art = el('div', 'card-art');
    var fallback = el('div', 'avatar-fallback', (contributor.login || '?').slice(0, 2).toUpperCase());
    if (contributor.avatarUrl) {
      var img = document.createElement('img');
      img.src = contributor.avatarUrl;
      img.alt = contributor.login;
      img.loading = 'lazy';
      img.onerror = function () {
        img.replaceWith(fallback);
      };
      art.appendChild(img);
    } else {
      art.appendChild(fallback);
    }
    cardEl.appendChild(art);

    var attacks = el('div', 'card-attacks');
    (card.attacks || []).forEach(function (atk) {
      var row = el('div', 'attack-row');
      var left = el('div');
      left.appendChild(el('div', 'attack-title', atk.name));
      left.appendChild(el('div', 'attack-meta', atk.metric));
      row.appendChild(left);
      row.appendChild(el('span', 'attack-dmg', atk.damage));
      attacks.appendChild(row);
    });
    cardEl.appendChild(attacks);

    var foot = el('div', 'card-foot');
    foot.appendChild(el('span', '', '#' + String(card.serial).padStart(3, '0') + ' · ' + card.rarity.toUpperCase()));
    foot.appendChild(el('span', '', card.releaseTag || 'main'));
    cardEl.appendChild(foot);

    bindTilt(cardEl);
    return cardEl;
  }

  function buildStandaloneCardSvg(contributor, card) {
    var border = RARITY_HEX[card.rarity] || '#94a3b8';
    var name = escapeXml((contributor.name || contributor.login).slice(0, 22));
    var initials = escapeXml((contributor.login || '?').slice(0, 2).toUpperCase());
    var serial = '#' + String(card.serial).padStart(3, '0');
    var repoName = escapeXml((state.repo && state.repo.fullName) || 'ContribDex');
    var atk1 = (card.attacks && card.attacks[0]) || { name: 'Commit', metric: '', damage: 10 };
    var atk2 = (card.attacks && card.attacks[1]) || { name: 'Merge', metric: '', damage: 20 };

    return [
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="448" viewBox="0 0 320 448">',
      '  <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1f2937"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs>',
      '  <rect x="6" y="6" width="308" height="436" rx="18" fill="url(#bg)" stroke="' + border + '" stroke-width="8"/>',
      '  <text x="24" y="40" fill="#f8fafc" font-family="system-ui,sans-serif" font-size="18" font-weight="700">' + name + '</text>',
      '  <text x="296" y="40" text-anchor="end" fill="' + border + '" font-family="system-ui,sans-serif" font-size="15" font-weight="800">PV ' + card.hp + '</text>',
      '  <rect x="24" y="56" width="272" height="164" rx="12" fill="#0b1220" stroke="rgba(255,255,255,0.18)" stroke-width="2"/>',
      '  <circle cx="160" cy="138" r="46" fill="' + border + '"/>',
      '  <text x="160" y="150" text-anchor="middle" fill="#0f172a" font-family="system-ui,sans-serif" font-size="30" font-weight="800">' + initials + '</text>',
      '  <text x="24" y="256" fill="#f8fafc" font-family="system-ui,sans-serif" font-size="14" font-weight="700">' + escapeXml(atk1.name) + '</text>',
      '  <text x="24" y="274" fill="#94a3b8" font-family="system-ui,sans-serif" font-size="11">' + escapeXml(atk1.metric) + '</text>',
      '  <text x="296" y="262" text-anchor="end" fill="' + border + '" font-family="system-ui,sans-serif" font-size="16" font-weight="800">' + atk1.damage + '</text>',
      '  <line x1="24" y1="292" x2="296" y2="292" stroke="rgba(255,255,255,0.12)"/>',
      '  <text x="24" y="320" fill="#f8fafc" font-family="system-ui,sans-serif" font-size="14" font-weight="700">' + escapeXml(atk2.name) + '</text>',
      '  <text x="24" y="338" fill="#94a3b8" font-family="system-ui,sans-serif" font-size="11">' + escapeXml(atk2.metric) + '</text>',
      '  <text x="296" y="326" text-anchor="end" fill="' + border + '" font-family="system-ui,sans-serif" font-size="16" font-weight="800">' + atk2.damage + '</text>',
      '  <text x="24" y="418" fill="#94a3b8" font-family="system-ui,sans-serif" font-size="11">' + serial + ' · ' + escapeXml(card.rarity.toUpperCase()) + '</text>',
      '  <text x="296" y="418" text-anchor="end" fill="#94a3b8" font-family="system-ui,sans-serif" font-size="11">' + repoName + '</text>',
      '</svg>',
    ].join('\n');
  }

  function openModal(index) {
    if (index < 0 || index >= visibleItems.length) return;
    activeIndex = index;
    var item = visibleItems[index];
    renderModalCard(item.contributor, item.card);
    if (typeof modal.showModal === 'function' && !modal.open) {
      modal.showModal();
    }
  }

  function renderModalCard(contributor, card) {
    activeContributor = contributor;
    activeCard = card;
    modalStage.textContent = '';
    lineageStrip.textContent = '';
    modalTitle.textContent = (contributor.name || contributor.login) + ' · #' + String(card.serial).padStart(3, '0');

    updateHash({ card: contributor.login, serial: card.serial });

    var bigCard = buildCardElement(contributor, card);
    modalStage.appendChild(bigCard);

    if (contributor.profileUrl) {
      profileLink.href = contributor.profileUrl;
      profileLink.hidden = false;
    } else {
      profileLink.hidden = true;
    }

    contributor.cards.forEach(function (c) {
      var btn = el('button', 'lineage-btn', '#' + String(c.serial).padStart(3, '0') + ' ' + c.rarity.toUpperCase());
      btn.type = 'button';
      if (c.serial === card.serial) btn.setAttribute('aria-current', 'true');
      btn.addEventListener('click', function () {
        renderModalCard(contributor, c);
      });
      lineageStrip.appendChild(btn);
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

    if (visibleItems.length === 0) {
      grid.appendChild(el('div', 'empty-state', 'Aucune carte ne correspond à ce filtre.'));
      return;
    }

    visibleItems.forEach(function (item, idx) {
      var slot = el('div', 'card-slot');
      var cardEl = buildCardElement(item.contributor, item.card);
      cardEl.addEventListener('click', function () { openModal(idx); });
      cardEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModal(idx);
        }
      });
      slot.appendChild(cardEl);

      if (!showAllCards && item.contributor.cards.length > 1) {
        slot.appendChild(el('span', 'badge-count', '×' + item.contributor.cards.length));
      }
      grid.appendChild(slot);
    });
  }

  function applyHashRoute() {
    var raw = (window.location.hash || '').replace(/^#/, '');
    if (!raw) return;
    var sp = new URLSearchParams(raw);
    if (sp.get('rarity')) {
      rarityFilter = sp.get('rarity');
      raritySelect.value = rarityFilter;
    }
    if (sp.get('q')) {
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

  searchInput.addEventListener('input', function (e) {
    searchQuery = e.target.value || '';
    renderGrid();
  });

  raritySelect.addEventListener('change', function (e) {
    rarityFilter = e.target.value || 'all';
    renderGrid();
  });

  toggleModeBtn.addEventListener('click', function () {
    showAllCards = !showAllCards;
    toggleModeBtn.setAttribute('aria-pressed', String(showAllCards));
    toggleModeBtn.textContent = showAllCards ? 'Toutes les cartes' : 'Meilleure carte';
    renderGrid();
  });

  document.getElementById('modal-close').addEventListener('click', function () {
    modal.close();
    updateHash({});
  });

  modal.addEventListener('close', function () {
    updateHash({});
  });

  document.getElementById('nav-prev').addEventListener('click', function () {
    if (visibleItems.length) openModal((activeIndex - 1 + visibleItems.length) % visibleItems.length);
  });
  document.getElementById('nav-next').addEventListener('click', function () {
    if (visibleItems.length) openModal((activeIndex + 1) % visibleItems.length);
  });

  if (copyLinkBtn) {
    copyLinkBtn.addEventListener('click', function () {
      var url = window.location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          copyLinkBtn.textContent = '✓ Copié';
          setTimeout(function () { copyLinkBtn.textContent = '🔗 Lien'; }, 1500);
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
    });
  }

  document.addEventListener('keydown', function (e) {
    if (!modal.open) return;
    if (e.key === 'ArrowLeft' && visibleItems.length) openModal((activeIndex - 1 + visibleItems.length) % visibleItems.length);
    if (e.key === 'ArrowRight' && visibleItems.length) openModal((activeIndex + 1) % visibleItems.length);
  });

  if (window.DeviceOrientationEvent) {
    gyroBtn.hidden = false;
    gyroBtn.addEventListener('click', function () {
      var req = window.DeviceOrientationEvent.requestPermission;
      var startGyro = function () {
        window.addEventListener('deviceorientation', function (ev) {
          var card = modalStage.querySelector('.pkmn-card');
          if (!card || ev.gamma === null || ev.beta === null) return;
          var rx = Math.max(-15, Math.min(15, (ev.beta - 45) * 0.4)).toFixed(2) + 'deg';
          var ry = Math.max(-15, Math.min(15, ev.gamma * 0.4)).toFixed(2) + 'deg';
          card.style.setProperty('--rx', rx);
          card.style.setProperty('--ry', ry);
        });
        gyroBtn.disabled = true;
      };
      if (typeof req === 'function') {
        req().then(function (res) { if (res === 'granted') startGyro(); }).catch(function () {});
      } else {
        startGyro();
      }
    });
  }

  renderGrid();
  applyHashRoute();
  window.addEventListener('hashchange', applyHashRoute);
})();
