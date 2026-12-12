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

