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
    var wasOpen = modal.open;
    if (!wasOpen) {
      lastFocusedBeforeModal = document.activeElement;
    }
    activeIndex = index;
    var item = visibleItems[index];
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var sourceCardEl = !wasOpen && lastFocusedBeforeModal && lastFocusedBeforeModal.classList && lastFocusedBeforeModal.classList.contains('pkmn-card')
      ? lastFocusedBeforeModal
      : null;

    var doOpen = function () {
      renderModalCard(item.contributor, item.card, slideDir || 0);
      modal.removeAttribute('data-closing');
      if (typeof modal.showModal === 'function' && !modal.open) {
        modal.showModal();
      }
    };

    if (!wasOpen && sourceCardEl && typeof document.startViewTransition === 'function' && !reduced) {
      sourceCardEl.style.viewTransitionName = 'active-card';
      var transition = document.startViewTransition(function () {
        sourceCardEl.style.viewTransitionName = '';
        doOpen();
        var stageCard = modalStage.querySelector('.pkmn-card');
        if (stageCard) stageCard.style.viewTransitionName = 'active-card';
      });
      transition.finished.finally(function () {
        sourceCardEl.style.viewTransitionName = '';
        var stageCard = modalStage.querySelector('.pkmn-card');
        if (stageCard) stageCard.style.viewTransitionName = '';
      });
    } else {
      doOpen();
    }
  }

  var activeFlipInner = null;

  function setModalCardFlipped(flipped) {
    if (!activeFlipInner) return;
    activeFlipInner.classList.toggle('is-flipped', Boolean(flipped));
    if (flipCardBtn) {
      flipCardBtn.setAttribute('aria-pressed', String(Boolean(flipped)));
    }
  }

  function buildCardBackElement(contributor, card) {
    var back = el('div', 'card-face card-face-back');
    back.setAttribute('aria-label', 'Card statistics breakdown');

    var header = el('div', 'back-header');
    var titleGroup = el('div', 'back-title-group');
    titleGroup.appendChild(el('div', 'back-name', contributor.name || contributor.login));
    titleGroup.appendChild(el('div', 'back-handle', '@' + contributor.login + ' · ' + (ELEMENT_LABEL[card.type] || card.type)));
    header.appendChild(titleGroup);
    header.appendChild(el('span', 'back-tier-pill', (RARITY_STAGE[card.rarity] || card.rarity.toUpperCase()) + ' · ' + card.scoreSnapshot + ' pts'));
    back.appendChild(header);

    var stats = card.statsSnapshot || {};
    var gridEl = el('div', 'back-stats-grid');
    var tiles = [
      { label: 'Commits', value: String(stats.commits || 0) },
      { label: 'PRs Merged', value: String(stats.prsMerged || 0) },
      { label: 'Issues Closed', value: String(stats.issuesClosed || 0) },
      { label: 'Lines ±', value: '+' + (stats.additions || 0) + ' / -' + (stats.deletions || 0) },
    ];
    tiles.forEach(function (t) {
      var tile = el('div', 'back-stat-tile');
      tile.appendChild(el('span', 'back-stat-value', t.value));
      tile.appendChild(el('span', 'back-stat-label', t.label));
      gridEl.appendChild(tile);
    });
    back.appendChild(gridEl);

    var lineageBox = el('div', 'back-lineage-section');
    var rank = RARITY_RANK[contributor.highestRarity] || 1;
    var lineageLabel = el('div', 'back-lineage-label');
    lineageLabel.appendChild(el('span', '', 'Evolution Lineage'));
    lineageLabel.appendChild(el('span', '', rank + ' / 5 Tiers'));
    lineageBox.appendChild(lineageLabel);
    var track = el('div', 'back-tier-track');
    for (var i = 1; i <= 5; i += 1) {
      track.appendChild(el('span', i <= rank ? 'back-tier-step is-unlocked' : 'back-tier-step'));
    }
    lineageBox.appendChild(track);
    back.appendChild(lineageBox);

    var unlockedDate = card.unlockedAt ? String(card.unlockedAt).slice(0, 10) : '—';
    var footer = el('div', 'back-footer');
    footer.appendChild(el('span', '', 'NO.' + String(card.serial).padStart(3, '0') + ' · ' + (card.primaryLanguage || 'Code')));
    footer.appendChild(el('span', '', 'Unlocked ' + unlockedDate));
    back.appendChild(footer);

    return back;
  }

  function renderModalCard(contributor, card, slideDir) {
    activeContributor = contributor;
    activeCard = card;
    activeFlipInner = null;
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

    var scene = el('div', 'card-flip-scene');
    var flipInner = el('div', 'card-flip-inner');
    var frontFace = el('div', 'card-face card-face-front');
    var bigCard = buildCardElement(contributor, card, { foreground: true, skipBindTilt: true });
    if (slideDir) {
      bigCard.style.setProperty('--slide-x', (slideDir > 0 ? 22 : -22) + 'px');
    }
    frontFace.appendChild(bigCard);
    var backFace = buildCardBackElement(contributor, card);
    flipInner.appendChild(frontFace);
    flipInner.appendChild(backFace);
    scene.appendChild(flipInner);
    modalStage.appendChild(scene);
    activeFlipInner = flipInner;
    setModalCardFlipped(false);

    scene.addEventListener('dblclick', function () {
      setModalCardFlipped(!flipInner.classList.contains('is-flipped'));
    });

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
  if (flipCardBtn) {
    flipCardBtn.addEventListener('click', function () {
      if (!activeFlipInner) return;
      setModalCardFlipped(!activeFlipInner.classList.contains('is-flipped'));
    });
  }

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

  // Keyboard shortcuts: Cmd+K / Ctrl+K / "/" for search; Esc clears search; "?" opens help; Arrows in grid & modal; F flips card
  document.addEventListener('keydown', function (e) {
    var activeEl = document.activeElement;
    var isTyping = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      if (searchInput && !modal.open) {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      }
      return;
    }

    if (e.key === 'Escape' && activeEl === searchInput && searchInput.value) {
      e.preventDefault();
      searchInput.value = '';
      searchQuery = '';
      renderGrid();
      return;
    }

    if (e.key === '/' && !isTyping && !modal.open && !(helpModal && helpModal.open)) {
      if (searchInput) {
        e.preventDefault();
        searchInput.focus();
      }
      return;
    }

    if (e.key === '?' && !isTyping && !modal.open && helpModal && !helpModal.open) {
      e.preventDefault();
      if (typeof helpModal.showModal === 'function') {
        helpModal.removeAttribute('data-closing');
        helpModal.showModal();
      }
      return;
    }

    if (!modal.open && !(helpModal && helpModal.open) && !isTyping) {
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && activeEl && activeEl.classList && activeEl.classList.contains('pkmn-card') && grid) {
        var cards = Array.prototype.slice.call(grid.querySelectorAll('.pkmn-card'));
        var idx = cards.indexOf(activeEl);
        if (idx >= 0 && cards.length > 1) {
          e.preventDefault();
          var nextIdx = e.key === 'ArrowRight' ? (idx + 1) % cards.length : (idx - 1 + cards.length) % cards.length;
          cards[nextIdx].focus();
        }
      }
      return;
    }

    if (!modal.open) return;
    if (e.key === 'ArrowLeft' && visibleItems.length) openModal((activeIndex - 1 + visibleItems.length) % visibleItems.length, -1);
    if (e.key === 'ArrowRight' && visibleItems.length) openModal((activeIndex + 1) % visibleItems.length, 1);
    if (e.key.toLowerCase() === 'f' && activeFlipInner) {
      e.preventDefault();
      setModalCardFlipped(!activeFlipInner.classList.contains('is-flipped'));
    }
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
