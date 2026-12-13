  // --- Interactive 3D Holo Engine (Interruptible Spring Physics + 0% Idle CPU) ---
  function applyHoloCoords(cardEl, nx, ny, maxTilt, opacityVal) {
    var x = Math.max(0, Math.min(1, nx));
    var y = Math.max(0, Math.min(1, ny));
    var dx = x - 0.5;
    var dy = y - 0.5;
    var hyp = Math.min(1, Math.sqrt(dx * dx + dy * dy) * 2);
    var rx = ((-dy) * maxTilt * 2).toFixed(2) + 'deg';
    var ry = (dx * maxTilt * 2).toFixed(2) + 'deg';
    var posx = (50 + dx * 60).toFixed(1) + '%';
    var posy = (50 + dy * 60).toFixed(1) + '%';
    var sparkleTx = (-dx * 14).toFixed(2) + '%';
    var sparkleTy = (-dy * 14).toFixed(2) + '%';
    var angle = (125 + dx * 45 - dy * 25).toFixed(1) + 'deg';

    cardEl.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
    cardEl.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    cardEl.style.setProperty('--posx', posx);
    cardEl.style.setProperty('--posy', posy);
    cardEl.style.setProperty('--sparkle-tx', sparkleTx);
    cardEl.style.setProperty('--sparkle-ty', sparkleTy);
    cardEl.style.setProperty('--hyp', hyp.toFixed(3));
    cardEl.style.setProperty('--angle', angle);
    cardEl.style.setProperty('--rx', rx);
    cardEl.style.setProperty('--ry', ry);
    if (opacityVal !== undefined) {
      cardEl.style.setProperty('--o', String(opacityVal));
    } else {
      cardEl.style.setProperty('--o', '1');
    }
  }

  function resetHoloCoords(cardEl, isForeground) {
    cardEl.style.setProperty('--mx', '50%');
    cardEl.style.setProperty('--my', '50%');
    cardEl.style.setProperty('--posx', '50%');
    cardEl.style.setProperty('--posy', '50%');
    cardEl.style.setProperty('--sparkle-tx', '0%');
    cardEl.style.setProperty('--sparkle-ty', '0%');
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
    var stiffness = isForeground ? 185 : 220;
    var damping = isForeground ? 21 : 24;

    var spring = { nx: 0.5, ny: 0.5, vx: 0, vy: 0, tx: 0.5, ty: 0.5, active: false };
    var springRaf = 0;
    var lastTime = 0;
    var demoRaf = 0;
    var cachedRect = null;

    function refreshRect() {
      cachedRect = cardEl.getBoundingClientRect();
    }

    function clearRect() {
      cachedRect = null;
    }

    function cancelDemo() {
      if (demoRaf) {
        cancelAnimationFrame(demoRaf);
        demoRaf = 0;
      }
    }

    function stopSpring() {
      if (springRaf) {
        cancelAnimationFrame(springRaf);
        springRaf = 0;
      }
    }

    function stepSpring(now) {
      if (!lastTime) lastTime = now;
      var dt = Math.min(0.032, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      var ax = (spring.tx - spring.nx) * stiffness - spring.vx * damping;
      var ay = (spring.ty - spring.ny) * stiffness - spring.vy * damping;
      spring.vx += ax * dt;
      spring.vy += ay * dt;
      spring.nx += spring.vx * dt;
      spring.ny += spring.vy * dt;

      var dist = Math.abs(spring.tx - spring.nx) + Math.abs(spring.ty - spring.ny);
      var vel = Math.abs(spring.vx) + Math.abs(spring.vy);

      if (dist < 0.0008 && vel < 0.002) {
        spring.nx = spring.tx;
        spring.ny = spring.ty;
        spring.vx = 0;
        spring.vy = 0;
        springRaf = 0;
        lastTime = 0;
        if (!spring.active) {
          resetHoloCoords(cardEl, isForeground);
        } else {
          applyHoloCoords(cardEl, spring.nx, spring.ny, maxTilt, 1);
        }
        return;
      }

      var restOpacity = spring.active ? 1 : (isForeground ? 0.45 + Math.min(0.55, dist * 2) : Math.min(1, dist * 3));
      applyHoloCoords(cardEl, spring.nx, spring.ny, maxTilt, restOpacity.toFixed(3));
      springRaf = requestAnimationFrame(stepSpring);
    }

    function ensureSpringRunning() {
      if (!springRaf) {
        lastTime = 0;
        springRaf = requestAnimationFrame(stepSpring);
      }
    }

    function isCardFlipped() {
      return isForeground && Boolean(cardEl.closest('.card-flip-inner.is-flipped'));
    }

    function updateFromClient(clientX, clientY) {
      if (isCardFlipped()) return;
      cancelDemo();
      var rect = cachedRect || cardEl.getBoundingClientRect();
      cachedRect = rect;
      if (!rect.width || !rect.height) return;
      spring.tx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      spring.ty = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      spring.active = true;
      cardEl.classList.add('is-active', 'is-interacting');
      ensureSpringRunning();
    }

    function onPointerEnter() {
      refreshRect();
    }

    function onPointerMove(e) {
      updateFromClient(e.clientX, e.clientY);
    }

    function onPointerDown(e) {
      refreshRect();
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
      clearRect();
      spring.active = false;
      spring.tx = 0.5;
      spring.ty = 0.5;
      cardEl.classList.remove('is-interacting');
      ensureSpringRunning();
    }

    target.addEventListener('pointerenter', onPointerEnter);
    target.addEventListener('pointermove', onPointerMove);
    target.addEventListener('pointerdown', onPointerDown);
    target.addEventListener('pointerleave', onReset);
    target.addEventListener('pointercancel', onReset);
    window.addEventListener('resize', clearRect, { passive: true });
    if (!isForeground) {
      window.addEventListener('scroll', clearRect, { passive: true });
    }
    if (isForeground) {
      target.addEventListener('pointerup', onReset);
      cardEl.addEventListener('touchmove', onTouchMove, { passive: false });
      cardEl.addEventListener('touchend', onReset);

      var start = performance.now();
      var duration = 1100;
      var demoStep = function (now) {
        var t = (now - start) / duration;
        if (t >= 1) {
          demoRaf = 0;
          spring.tx = 0.5;
          spring.ty = 0.5;
          spring.active = false;
          ensureSpringRunning();
          return;
        }
        var ease = Math.sin(t * Math.PI);
        spring.nx = 0.5 + Math.sin(t * Math.PI * 2) * 0.24 * ease;
        spring.ny = 0.5 + Math.cos(t * Math.PI * 2) * 0.16 * ease;
        spring.tx = spring.nx;
        spring.ty = spring.ny;
        cardEl.classList.add('is-active');
        applyHoloCoords(cardEl, spring.nx, spring.ny, maxTilt * 0.52, 1);
        demoRaf = requestAnimationFrame(demoStep);
      };
      demoRaf = requestAnimationFrame(demoStep);
    }

    return function cleanup() {
      cancelDemo();
      stopSpring();
      clearRect();
      target.removeEventListener('pointerenter', onPointerEnter);
      target.removeEventListener('pointermove', onPointerMove);
      target.removeEventListener('pointerdown', onPointerDown);
      target.removeEventListener('pointerleave', onReset);
      target.removeEventListener('pointercancel', onReset);
      window.removeEventListener('resize', clearRect);
      if (!isForeground) {
        window.removeEventListener('scroll', clearRect);
      }
      if (isForeground) {
        target.removeEventListener('pointerup', onReset);
        cardEl.removeEventListener('touchmove', onTouchMove);
        cardEl.removeEventListener('touchend', onReset);
      }
    };
  }
