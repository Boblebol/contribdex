  // --- Sonner-Inspired Stacked Toasts (max 3 depth, hover pause, swipe-to-dismiss) ---
  var MAX_VISIBLE_TOASTS = 3;
  var activeToasts = [];
  var toastsPaused = false;

  if (toastRegion) {
    toastRegion.addEventListener('pointerenter', function () {
      toastsPaused = true;
      toastRegion.setAttribute('data-expanded', 'true');
      activeToasts.forEach(function (t) { t.pause(); });
    });
    toastRegion.addEventListener('pointerleave', function () {
      toastsPaused = false;
      toastRegion.removeAttribute('data-expanded');
      activeToasts.forEach(function (t) { t.resume(); });
    });
  }

  function layoutToasts() {
    var total = activeToasts.length;
    activeToasts.forEach(function (entry, i) {
      var depth = total - 1 - i;
      entry.node.style.setProperty('--toast-index', String(depth));
      entry.node.setAttribute('data-depth', String(Math.min(depth, MAX_VISIBLE_TOASTS)));
    });
  }

  function showToast(message) {
    if (!toastRegion) return;

    while (activeToasts.length >= MAX_VISIBLE_TOASTS) {
      activeToasts[0].dismiss();
    }

    var item = el('div', 'toast-item');
    var check = el('span', 'toast-check', '✓');
    check.setAttribute('aria-hidden', 'true');
    item.appendChild(check);
    item.appendChild(el('span', '', message));

    var remaining = 2400;
    var timerId = 0;
    var startedAt = 0;
    var dismissed = false;

    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      clearTimeout(timerId);
      activeToasts = activeToasts.filter(function (t) { return t !== entry; });
      layoutToasts();
      item.classList.add('is-leaving');
      setTimeout(function () {
        if (item.parentNode === toastRegion) item.remove();
      }, 260);
    }

    function pause() {
      if (dismissed || !timerId) return;
      clearTimeout(timerId);
      timerId = 0;
      remaining = Math.max(400, remaining - (performance.now() - startedAt));
    }

    function resume() {
      if (dismissed || timerId || toastsPaused) return;
      startedAt = performance.now();
      timerId = setTimeout(dismiss, remaining);
    }

    // Swipe-to-dismiss (horizontal or downward)
    var swipeStartX = 0;
    var swipeStartY = 0;
    var swiping = false;
    item.addEventListener('pointerdown', function (e) {
      swiping = true;
      swipeStartX = e.clientX;
      swipeStartY = e.clientY;
      if (typeof item.setPointerCapture === 'function' && e.pointerId !== undefined) {
        try { item.setPointerCapture(e.pointerId); } catch (_e) {}
      }
      item.classList.add('is-swiping');
      pause();
    });
    item.addEventListener('pointermove', function (e) {
      if (!swiping) return;
      var dx = e.clientX - swipeStartX;
      var dy = Math.max(0, e.clientY - swipeStartY);
      item.style.setProperty('--swipe-x', dx.toFixed(1) + 'px');
      item.style.setProperty('--swipe-y', dy.toFixed(1) + 'px');
    });
    var endSwipe = function (e) {
      if (!swiping) return;
      swiping = false;
      item.classList.remove('is-swiping');
      var dx = e ? e.clientX - swipeStartX : 0;
      var dy = e ? Math.max(0, e.clientY - swipeStartY) : 0;
      if (Math.abs(dx) > 64 || dy > 32) {
        dismiss();
      } else {
        item.style.removeProperty('--swipe-x');
        item.style.removeProperty('--swipe-y');
        resume();
      }
    };
    item.addEventListener('pointerup', endSwipe);
    item.addEventListener('pointercancel', endSwipe);

    var entry = { node: item, dismiss: dismiss, pause: pause, resume: resume };
    activeToasts.push(entry);
    toastRegion.appendChild(item);
    layoutToasts();
    resume();
  }
