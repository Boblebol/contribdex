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

  function clearSheetDragState(dialogEl) {
    dialogEl.classList.remove('is-dragging', 'is-snapping');
    dialogEl.style.removeProperty('--sheet-drag-progress');
    document.documentElement.classList.remove('is-sheet-dragging');
    document.documentElement.style.removeProperty('--sheet-drag-progress');
  }

  function closeDialogAnimated(dialogEl) {
    if (!dialogEl || !dialogEl.open) return;
    clearSheetDragState(dialogEl);
    dialogEl.style.transform = '';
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
    var activePointerId = null;
    var cachedSheetHeight = 420;

    function setDragProgress(p) {
      var clamped = Math.max(0, Math.min(1, p));
      var val = clamped.toFixed(3);
      dialogEl.style.setProperty('--sheet-drag-progress', val);
      document.documentElement.style.setProperty('--sheet-drag-progress', val);
    }

    function onStart(e) {
      if (window.innerWidth > 600) return;
      if (e.target && e.target.closest && e.target.closest('button, a')) return;
      if (dragging) return;
      dragging = true;
      activePointerId = e.pointerId !== undefined ? e.pointerId : null;
      startY = e.clientY;
      startTime = performance.now();
      deltaY = 0;
      cachedSheetHeight = Math.max(240, (dialogEl.offsetHeight || 420) * 0.65);
      dialogEl.classList.remove('is-snapping');
      dialogEl.classList.add('is-dragging');
      document.documentElement.classList.add('is-sheet-dragging');
      setDragProgress(0);
    }

    function onMove(e) {
      if (!dragging) return;
      if (activePointerId !== null && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
      var raw = e.clientY - startY;
      if (raw < 0) {
        // Non-linear iOS rubber-band damping when pulling upward
        deltaY = -Math.min(48, Math.pow(-raw, 0.72) * 1.4);
        setDragProgress(0);
      } else {
        deltaY = raw;
        setDragProgress(deltaY / cachedSheetHeight);
      }
      dialogEl.style.transform = 'translateY(' + deltaY.toFixed(1) + 'px)';
    }

    function onEnd(e) {
      if (!dragging) return;
      if (activePointerId !== null && e && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
      dragging = false;
      activePointerId = null;
      var elapsed = Math.max(1, performance.now() - startTime);
      var velocity = deltaY / elapsed;
      dialogEl.classList.remove('is-dragging');
      document.documentElement.classList.remove('is-sheet-dragging');

      if (deltaY > 110 || velocity > 0.55) {
        dialogEl.style.transform = '';
        clearSheetDragState(dialogEl);
        closeDialogAnimated(dialogEl);
      } else {
        // Spring snap-back to open resting position
        dialogEl.classList.add('is-snapping');
        setDragProgress(0);
        dialogEl.style.transform = '';
        setTimeout(function () {
          clearSheetDragState(dialogEl);
        }, 380);
      }
    }

    handles.forEach(function (h) {
      h.addEventListener('pointerdown', onStart);
    });
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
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
