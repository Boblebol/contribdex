  function getContributorBio(contributor) {
    if (contributor.bio && String(contributor.bio).trim()) {
      return String(contributor.bio).trim();
    }
    var repoName = (state.repo && state.repo.fullName) ? state.repo.fullName : 'this repository';
    return 'Contributor on ' + repoName + '.';
  }

  function getEvolutionLabel(contributor, card) {
    if (card.evolvesFrom) return 'Evolves from ' + card.evolvesFrom;
    if (card.stage > 0) return 'Evolves from ' + (contributor.name || contributor.login);
    return '';
  }

  function buildCardElement(contributor, card, opts) {
    var options = opts || {};
    var cardEl = el('article', 'pkmn-card' + (options.foreground ? ' is-foreground' : ''));
    cardEl.setAttribute('data-rarity', card.rarity);
    cardEl.setAttribute('data-type', card.type);
    if (!options.foreground) {
      cardEl.setAttribute('role', 'button');
      cardEl.setAttribute('tabindex', '0');
    }
    cardEl.setAttribute('aria-label', (contributor.name || contributor.login) + ', ' + (RARITY_STAGE[card.rarity] || card.rarity) + ', ' + card.hp + ' HP');

    cardEl.appendChild(el('div', 'card-shine'));
    cardEl.appendChild(el('div', 'card-sparkle'));
    cardEl.appendChild(el('div', 'card-glare'));

    var inner = el('div', 'card-inner');

    // 1. Official Top Header: [STAGE] Name | HP + Energy Orb
    var head = el('div', 'card-head');
    var titleGroup = el('div', 'card-title-group');
    titleGroup.appendChild(el('span', 'stage-pill', RARITY_STAGE[card.rarity] || 'BASIC'));
    titleGroup.appendChild(el('span', 'card-name', contributor.name || contributor.login));
    head.appendChild(titleGroup);

    var hpGroup = el('div', 'card-hp-group');
    hpGroup.appendChild(el('span', 'card-hp-label', 'HP'));
    hpGroup.appendChild(el('span', 'card-hp', card.hp));
    var energyOrb = el('span', 'energy-orb');
    energyOrb.setAttribute('aria-hidden', 'true');
    energyOrb.appendChild(createElementIconSvg(card.type));
    hpGroup.appendChild(energyOrb);
    head.appendChild(hpGroup);
    inner.appendChild(head);

    // 2. Official Evolution Line (for evolved cards)
    var evoText = getEvolutionLabel(contributor, card);
    if (evoText) {
      inner.appendChild(el('div', 'card-evolves', evoText));
    }

    // 3. Framed Artwork Window
    var artFrame = el('div', 'card-art-frame');
    var art = el('div', 'card-art');
    var fallback = el('div', 'avatar-fallback', (contributor.login || '?').slice(0, 2).toUpperCase());
    if (contributor.avatarUrl) {
      var img = document.createElement('img');
      img.src = contributor.avatarUrl;
      img.alt = contributor.login;
      img.width = 96;
      img.height = 96;
      img.decoding = 'async';
      if (options.foreground || options.priority) {
        img.loading = 'eager';
        img.fetchPriority = 'high';
      } else {
        img.loading = 'lazy';
      }
      img.onerror = function () {
        img.replaceWith(fallback);
      };
      art.appendChild(img);
    } else {
      art.appendChild(fallback);
    }
    artFrame.appendChild(art);
    inner.appendChild(artFrame);

    // 4. Official Pokédex Metallic Info Strip
    var serialStr = 'NO.' + String(card.serial).padStart(3, '0');
    var typeName = ELEMENT_LABEL[card.type] || 'Colorless';
    inner.appendChild(
      el('div', 'card-caption-bar', serialStr + ' · ' + typeName + ' · ' + card.scoreAtUnlock + ' pts')
    );

    // 5. Classic Simple Pokémon Attacks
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
      if (atk.metric && String(atk.metric).trim()) {
        info.appendChild(el('div', 'attack-meta', atk.metric));
      }
      row.appendChild(info);

      row.appendChild(el('span', 'attack-dmg', atk.damage));
      attacks.appendChild(row);
    });
    inner.appendChild(attacks);

    // 6. Official Weakness / Retreat Strip
    var wrBar = el('div', 'card-wr-bar');
    var weakType = ELEMENT_WEAKNESS[card.type] || 'fighting';
    var weakColors = ELEMENT_COLORS[weakType] || ELEMENT_COLORS.colorless;
    var weakItem = el('span', 'wr-item');
    weakItem.appendChild(el('span', '', 'Weakness'));
    var weakOrb = el('span', 'wr-orb');
    weakOrb.setAttribute('aria-hidden', 'true');
    weakOrb.style.background = weakColors.orb;
    weakOrb.style.color = weakColors.orbInk || '#ffffff';
    weakOrb.appendChild(createElementIconSvg(weakType));
    weakItem.appendChild(weakOrb);
    weakItem.appendChild(el('span', '', '×2'));
    wrBar.appendChild(weakItem);

    var retreatItem = el('span', 'wr-item');
    retreatItem.appendChild(el('span', '', 'Retreat'));
    var retreatCount = Math.max(1, Math.min(3, Number(ELEMENT_RETREAT[card.type]) || 1));
    for (var r = 0; r < retreatCount; r++) {
      var retOrb = el('span', 'wr-orb');
      retOrb.setAttribute('aria-hidden', 'true');
      retOrb.style.background = '#e2e8f0';
      retOrb.style.color = '#1e293b';
      retOrb.appendChild(createElementIconSvg('colorless'));
      retreatItem.appendChild(retOrb);
    }
    wrBar.appendChild(retreatItem);
    inner.appendChild(wrBar);

    // 7. Official Pokédex Flavor Box (User Description / Bio)
    inner.appendChild(el('div', 'card-bio-box', getContributorBio(contributor)));

    // 8. Official Micro-Footer (Serial · Rarity + Pips)
    var foot = el('div', 'card-foot');
    foot.appendChild(el('span', '', '#' + String(card.serial).padStart(3, '0') + ' · ' + (RARITY_LABEL[card.rarity] || card.rarity.toUpperCase())));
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
    var isDarkBody = isFullArt || card.type === 'darkness';
    var bgA = card.rarity === 'gold' ? '#855808' : isFullArt ? (palette.artB || '#1e293b') : palette.a;
    var bgB = card.rarity === 'gold' ? '#2e1c02' : isFullArt ? '#090d18' : palette.b;
    var ink = card.rarity === 'gold' ? '#fef9c3' : isFullArt ? '#ffffff' : palette.ink;
    var iconPath = ELEMENT_ICON_PATH[card.type] || ELEMENT_ICON_PATH.colorless || '';
    var name = escapeXml((contributor.name || contributor.login).slice(0, 20));
    var initials = escapeXml((contributor.login || '?').slice(0, 2).toUpperCase());
    var serial = '#' + String(card.serial).padStart(3, '0');
    var stage = RARITY_STAGE[card.rarity] || 'BASIC';
    var sym = ELEMENT_SYMBOL[card.type] || '◈';
    var evo = escapeXml(getEvolutionLabel(contributor, card).slice(0, 38));
    var bio = escapeXml(getContributorBio(contributor).slice(0, 56));
    var typeLabel = escapeXml(ELEMENT_LABEL[card.type] || 'Colorless');
    var stripText = 'NO.' + String(card.serial).padStart(3, '0') + ' · ' + typeLabel + ' · ' + card.scoreAtUnlock + ' pts';
    var atk1 = (card.attacks && card.attacks[0]) || { name: 'Tackle', cost: 1, metric: '', damage: 20 };
    var atk2 = (card.attacks && card.attacks[1]) || { name: 'Body Slam', cost: 2, metric: '', damage: 50 };
    var atk1Cost = Math.max(1, Math.min(3, Number(atk1.cost) || 1));
    var atk2Cost = Math.max(1, Math.min(3, Number(atk2.cost) || 2));

    var renderCostOrbs = function (count, y) {
      var orbs = [];
      for (var i = 0; i < count; i += 1) {
        orbs.push('  <circle cx="' + (32 + i * 16) + '" cy="' + (y - 5) + '" r="6" fill="' + palette.orb + '" stroke="#ffffff" stroke-width="1.2"/>');
      }
      return orbs.join('\n');
    };

    return [
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="448" viewBox="0 0 320 448" role="img" aria-label="' + name + ' · ' + escapeXml(card.rarity.toUpperCase()) + ' · ' + card.scoreAtUnlock + ' pts">',
      '  <defs>',
      '    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + bgA + '"/><stop offset="100%" stop-color="' + bgB + '"/></linearGradient>',
      '    <linearGradient id="art" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + (palette.artA || palette.orb) + '"/><stop offset="100%" stop-color="' + (palette.artB || '#0f172a') + '"/></linearGradient>',
      '  </defs>',
      '  <rect x="4" y="4" width="312" height="440" rx="18" fill="' + border + '"/>',
      '  <rect x="14" y="14" width="292" height="420" rx="12" fill="url(#bg)"/>',
      '  <rect x="24" y="24" width="56" height="18" rx="9" fill="#ffffff" fill-opacity="0.9"/>',
      '  <text x="52" y="36.5" text-anchor="middle" fill="#1e293b" font-family="system-ui,sans-serif" font-size="9.5" font-weight="900">' + stage + '</text>',
      '  <text x="86" y="39" fill="' + ink + '" font-family="system-ui,sans-serif" font-size="16" font-weight="900">' + name + '</text>',
      '  <text x="268" y="39" text-anchor="end" fill="' + ink + '" font-family="system-ui,sans-serif" font-size="14" font-weight="900">HP ' + card.hp + '</text>',
      '  <circle cx="284" cy="34" r="10" fill="' + palette.orb + '" stroke="#ffffff" stroke-width="1.5"/>',
      '  <g transform="translate(277.6, 27.6) scale(0.8)" fill="' + (palette.orbInk || '#ffffff') + '"><path d="' + iconPath + '"/></g>',
      evo ? '  <text x="26" y="53" fill="' + ink + '" fill-opacity="0.84" font-family="system-ui,sans-serif" font-size="9.5" font-style="italic" font-weight="700">' + evo + '</text>' : '',
      '  <rect x="24" y="60" width="272" height="146" rx="8" fill="url(#art)" stroke="#e2e8f0" stroke-width="3"/>',
      '  <circle cx="160" cy="133" r="44" fill="' + palette.orb + '" stroke="#ffffff" stroke-width="3"/>',
      '  <text x="160" y="144" text-anchor="middle" fill="' + (palette.orbInk || '#ffffff') + '" font-family="system-ui,sans-serif" font-size="28" font-weight="900">' + initials + '</text>',
      '  <rect x="24" y="212" width="272" height="20" rx="5" fill="' + (isDarkBody ? 'rgba(0,0,0,0.40)' : 'rgba(255,255,255,0.72)') + '"/>',
      '  <text x="160" y="226" text-anchor="middle" fill="' + (isDarkBody ? '#ffffff' : '#1e293b') + '" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800">' + stripText + '</text>',
      renderCostOrbs(atk1Cost, 266),
      '  <text x="' + (34 + atk1Cost * 16) + '" y="266" fill="' + ink + '" font-family="system-ui,sans-serif" font-size="15" font-weight="800">' + escapeXml(atk1.name) + '</text>',
      '  <text x="294" y="268" text-anchor="end" fill="' + ink + '" font-family="system-ui,sans-serif" font-size="18" font-weight="900">' + atk1.damage + '</text>',
      '  <line x1="26" y1="284" x2="294" y2="284" stroke="' + ink + '" stroke-opacity="0.2"/>',
      renderCostOrbs(atk2Cost, 314),
      '  <text x="' + (34 + atk2Cost * 16) + '" y="314" fill="' + ink + '" font-family="system-ui,sans-serif" font-size="15" font-weight="800">' + escapeXml(atk2.name) + '</text>',
      '  <text x="294" y="316" text-anchor="end" fill="' + ink + '" font-family="system-ui,sans-serif" font-size="18" font-weight="900">' + atk2.damage + '</text>',
      '  <rect x="24" y="346" width="272" height="44" rx="6" fill="' + (isDarkBody ? 'rgba(0,0,0,0.34)' : 'rgba(255,255,255,0.52)') + '" stroke="' + ink + '" stroke-opacity="0.2"/>',
      '  <text x="34" y="372" fill="' + ink + '" font-family="system-ui,sans-serif" font-size="10.5" font-style="italic">' + bio + '</text>',
      '  <text x="26" y="418" fill="' + ink + '" fill-opacity="0.82" font-family="system-ui,sans-serif" font-size="11" font-weight="700">' + serial + ' · ' + escapeXml(card.rarity.toUpperCase()) + '</text>',
      '  <text x="294" y="418" text-anchor="end" fill="' + ink + '" font-family="system-ui,sans-serif" font-size="12" font-weight="800">' + (RARITY_PIPS[card.rarity] || '◆') + '</text>',
      '</svg>',
    ].filter(Boolean).join('\n');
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
    var isFlipped = Boolean(flipped);
    activeFlipInner.classList.toggle('is-flipped', isFlipped);
    var front = activeFlipInner.querySelector('.card-face-front');
    var back = activeFlipInner.querySelector('.card-face-back');
    if (front) {
      front.setAttribute('aria-hidden', String(isFlipped));
      front.inert = isFlipped;
      if (isFlipped) {
        var frontCard = front.querySelector('.pkmn-card');
        if (frontCard) resetHoloCoords(frontCard, true);
      }
    }
    if (back) {
      back.setAttribute('aria-hidden', String(!isFlipped));
      back.inert = !isFlipped;
    }
    if (flipCardBtn) {
      flipCardBtn.setAttribute('aria-pressed', String(isFlipped));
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
    header.appendChild(el('span', 'back-tier-pill', (RARITY_STAGE[card.rarity] || card.rarity.toUpperCase()) + ' · ' + card.scoreAtUnlock + ' pts'));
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
    footer.appendChild(el('span', '', 'NO.' + String(card.serial).padStart(3, '0') + ' · ' + (ELEMENT_LABEL[card.type] || card.type)));
    footer.appendChild(el('span', '', 'Unlocked ' + unlockedDate));
    back.appendChild(footer);

    return back;
  }

  function renderModalCard(contributor, card, slideDir) {
    activeContributor = contributor;
    activeCard = card;
    var matchedIdx = visibleItems.findIndex(function (it) {
      return it.contributor.id === contributor.id && it.card.serial === card.serial;
    });
    if (matchedIdx !== -1) {
      activeIndex = matchedIdx;
    }
    activeFlipInner = null;
    modalStage.textContent = '';
    lineageStrip.textContent = '';
    modalTitle.textContent = (contributor.name || contributor.login) + ' · #' + String(card.serial).padStart(3, '0');
    if (modalSubtitle) {
      var evo = getEvolutionLabel(contributor, card);
      modalSubtitle.textContent = (RARITY_STAGE[card.rarity] || card.rarity.toUpperCase()) + (evo ? ' · ' + evo : '') + ' · ' + contributor.currentScore + ' pts';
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

    var lastFlipAt = 0;
    var toggleFlip = function () {
      var now = Date.now();
      if (now - lastFlipAt < 240) return;
      lastFlipAt = now;
      setModalCardFlipped(!flipInner.classList.contains('is-flipped'));
    };

    scene.addEventListener('dblclick', toggleFlip);

    var lastTapTime = 0;
    var tapStartX = 0;
    var tapStartY = 0;
    var tapMoved = false;
    scene.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'touch') return;
      tapStartX = e.clientX;
      tapStartY = e.clientY;
      tapMoved = false;
    }, { passive: true });
    scene.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'touch' || tapMoved) return;
      if (Math.abs(e.clientX - tapStartX) > 18 || Math.abs(e.clientY - tapStartY) > 18) {
        tapMoved = true;
      }
    }, { passive: true });
    scene.addEventListener('pointerup', function (e) {
      if (e.pointerType !== 'touch' || tapMoved) return;
      var now = Date.now();
      if (now - lastTapTime < 320) {
        lastTapTime = 0;
        toggleFlip();
      } else {
        lastTapTime = now;
      }
    });

    modalStageCleanup = bindTilt(bigCard, { maxTilt: 24, foreground: true, stageEl: modalStage });

    if (contributor.profileUrl) {
      profileLink.href = contributor.profileUrl;
      profileLink.hidden = false;
    } else {
      profileLink.hidden = true;
    }

    contributor.cards.forEach(function (c, idx) {
      var prefix = idx > 0 ? '→ ' : '';
      var btn = el('button', 'lineage-btn', prefix + '#' + String(c.serial).padStart(3, '0') + ' ' + (RARITY_STAGE[c.rarity] || c.rarity.toUpperCase()));
      btn.type = 'button';
      if (c.serial === card.serial) btn.setAttribute('aria-current', 'true');
      btn.addEventListener('click', function () {
        var dir = c.serial > card.serial ? 1 : c.serial < card.serial ? -1 : 0;
        renderModalCard(contributor, c, dir);
        var currentBtn = lineageStrip.querySelector('.lineage-btn[aria-current="true"]');
        if (currentBtn && typeof currentBtn.focus === 'function') currentBtn.focus();
      });
      lineageStrip.appendChild(btn);
    });
  }

  function renderGrid(opts) {
    var options = opts || {};
    var animateEntrance = options.animate !== false;
    grid.textContent = '';
    visibleItems = [];

    var sortedContributors = contributors.slice().sort(function (a, b) {
      return b.currentScore - a.currentScore;
    });

    var q = searchQuery.trim().toLowerCase();
    sortedContributors.forEach(function (c) {
      if (q && c.login.toLowerCase().indexOf(q) === -1 && (c.name || '').toLowerCase().indexOf(q) === -1) {
        return;
      }

      (c.cards || []).forEach(function (card) {
        if (!card) return;
        if (rarityFilter !== 'all' && card.rarity !== rarityFilter) return;
        visibleItems.push({ contributor: c, card: card });
      });
    });

    if (gridStatus) {
      gridStatus.textContent = visibleItems.length === totalCards
        ? 'Showing all ' + totalCards + ' cards'
        : 'Showing ' + visibleItems.length + ' of ' + totalCards + ' cards';
    }

    if (visibleItems.length === 0) {
      var empty = el('div', 'empty-state');
      empty.appendChild(el('p', 'empty-state-text', 'No cards match this filter.'));
      var resetBtn = el('button', 'apple-btn apple-btn-secondary empty-reset-btn', 'Reset filters');
      resetBtn.type = 'button';
      resetBtn.addEventListener('click', function () {
        searchQuery = '';
        if (searchInput) searchInput.value = '';
        setRarityFilter('all');
      });
      empty.appendChild(resetBtn);
      grid.appendChild(empty);
      return;
    }

    var fragment = document.createDocumentFragment();
    visibleItems.forEach(function (item, idx) {
      var slot = el('div', 'card-slot' + (animateEntrance ? '' : ' no-enter-anim'));
      slot.setAttribute('data-type', item.card.type);
      if (animateEntrance) {
        slot.style.setProperty('--enter-delay', Math.min(idx, 10) * 22 + 'ms');
      }

      var frameWrap = el('div', 'card-frame-wrap');
      var cardEl = buildCardElement(item.contributor, item.card, { priority: idx < 6 });
      cardEl.addEventListener('click', function () { openModal(idx); });
      cardEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          openModal(idx);
        } else if (e.key === ' ') {
          e.preventDefault();
        }
      });
      cardEl.addEventListener('keyup', function (e) {
        if (e.key === ' ') {
          e.preventDefault();
          openModal(idx);
        }
      });
      frameWrap.appendChild(cardEl);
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

      fragment.appendChild(slot);
    });
    grid.appendChild(fragment);
  }

  function setRarityFilter(value, skipRender) {
    rarityFilter = value || 'all';
    document.querySelectorAll('.rarity-chip').forEach(function (chip) {
      chip.setAttribute('aria-pressed', String(chip.getAttribute('data-rarity') === rarityFilter));
    });
    if (!skipRender) {
      renderGrid({ animate: false });
    }
  }

  function bootBinder() {
    var raw = (window.location.hash || '').replace(/^#/, '');
    var sp = raw ? new URLSearchParams(raw) : null;
    if (sp && sp.get('rarity')) {
      setRarityFilter(sp.get('rarity'), true);
    }
    if (sp && sp.get('q') && searchInput) {
      searchQuery = sp.get('q');
      searchInput.value = searchQuery;
    }

    renderGrid({ animate: true });

    var targetLogin = sp ? (sp.get('card') || sp.get('focus')) : null;
    if (targetLogin) {
      var targetSerial = sp.get('serial') ? Number(sp.get('serial')) : null;
      var foundIdx = visibleItems.findIndex(function (it) {
        if (it.contributor.login.toLowerCase() !== targetLogin.toLowerCase()) return false;
        return targetSerial ? it.card.serial === targetSerial : true;
      });
      if (foundIdx === -1) {
        foundIdx = visibleItems.findIndex(function (it) {
          return it.contributor.login.toLowerCase() === targetLogin.toLowerCase();
        });
      }
      if (foundIdx !== -1) {
        openModal(foundIdx);
      }
    }
  }

  // --- Controls Wiring (Debounced Name Search + Rarity Pills) ---
  var searchTimer = 0;
  if (searchInput) {
    searchInput.addEventListener('input', function (e) {
      searchQuery = e.target.value || '';
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        renderGrid({ animate: false });
      }, 120);
    });
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        clearTimeout(searchTimer);
        if (searchInput.value) {
          searchInput.value = '';
          searchQuery = '';
          renderGrid({ animate: false });
        }
        searchInput.blur();
      }
    });
  }

  document.querySelectorAll('.rarity-chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      setRarityFilter(chip.getAttribute('data-rarity') || 'all');
    });
  });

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
      var fallbackCopy = function () {
        try {
          var ta = document.createElement('textarea');
          ta.value = url;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          var ok = document.execCommand('copy');
          ta.remove();
          showToast(ok ? 'Link copied to clipboard' : 'Copy failed — copy URL from address bar');
        } catch (_e) {
          showToast('Copy failed — copy URL from address bar');
        }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          showToast('Link copied to clipboard');
        }).catch(fallbackCopy);
      } else {
        fallbackCopy();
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

  // Keyboard shortcuts: Cmd+K / "/" for search; Esc clears search; "?" opens help; Arrows in grid & modal; F flips card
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

    if (!modal.open && !isTyping && e.key === '/') {
      if (searchInput) {
        e.preventDefault();
        searchInput.focus();
      }
      return;
    }

    if (!modal.open && !isTyping && e.key === '?' && helpModal && !helpModal.open) {
      e.preventDefault();
      helpModal.removeAttribute('data-closing');
      if (typeof helpModal.showModal === 'function') helpModal.showModal();
      return;
    }

    if (!modal.open && !isTyping && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      var cards = Array.prototype.slice.call(grid.querySelectorAll('.pkmn-card'));
      var focusedIdx = cards.indexOf(activeEl);
      if (focusedIdx !== -1 && cards.length > 1) {
        e.preventDefault();
        var nextCardIdx = e.key === 'ArrowRight'
          ? (focusedIdx + 1) % cards.length
          : (focusedIdx - 1 + cards.length) % cards.length;
        cards[nextCardIdx].focus();
      }
      return;
    }

    if (!modal.open) return;
    if (e.key === 'ArrowLeft' && visibleItems.length) {
      e.preventDefault();
      openModal((activeIndex - 1 + visibleItems.length) % visibleItems.length, -1);
    } else if (e.key === 'ArrowRight' && visibleItems.length) {
      e.preventDefault();
      openModal((activeIndex + 1) % visibleItems.length, 1);
    } else if ((e.key === 'f' || e.key === 'F') && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      if (activeFlipInner) {
        setModalCardFlipped(!activeFlipInner.classList.contains('is-flipped'));
      }
    }
  });

  // Mobile gyro support on touch devices (hidden on desktop and reduced-motion)
  var isCoarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  var prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (gyroBtn && typeof DeviceOrientationEvent !== 'undefined' && isCoarsePointer && !prefersReducedMotion) {
    gyroBtn.hidden = false;
    gyroBtn.addEventListener('click', function () {
      var attach = function () {
        window.addEventListener('deviceorientation', function (ev) {
          if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
          var activeCardEl = modalStage.querySelector('.pkmn-card');
          if (!activeCardEl || !modal.open) return;
          var rx = Math.max(-24, Math.min(24, ((ev.beta || 0) - 45) * 0.6));
          var ry = Math.max(-24, Math.min(24, (ev.gamma || 0) * 0.6));
          var px = Math.max(0, Math.min(100, 50 + ry * 2));
          var py = Math.max(0, Math.min(100, 50 - rx * 2));
          activeCardEl.style.setProperty('--rx', rx.toFixed(2) + 'deg');
          activeCardEl.style.setProperty('--ry', ry.toFixed(2) + 'deg');
          activeCardEl.style.setProperty('--mx', px.toFixed(1) + '%');
          activeCardEl.style.setProperty('--my', py.toFixed(1) + '%');
          activeCardEl.style.setProperty('--posx', px.toFixed(1) + '%');
          activeCardEl.style.setProperty('--posy', py.toFixed(1) + '%');
          activeCardEl.style.setProperty('--o', '1');
        });
        gyroBtn.textContent = 'Gyro On';
        gyroBtn.disabled = true;
        showToast('Motion tilt enabled');
      };
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().then(function (res) {
          if (res === 'granted') attach();
          else showToast('Motion sensor access denied');
        }).catch(function () {
          showToast('Motion sensor unavailable');
        });
      } else {
        attach();
      }
    });
  }

  bootBinder();
