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

