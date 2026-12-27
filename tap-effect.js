/* ==========================================================================
   Sumit Gifts — Tap Anywhere "GIFTS!" Sticker Effect
   - Single pointerdown listener on document (mouse + touch)
   - Ignores scroll/swipe gestures (pointer movement >= 10px)
   - Clamps stickers strictly inside viewport edges
   - Max 12 concurrent stickers; auto-removes finished DOM nodes
   - Uses GSAP when available, falling back to Web Animations API
   - Respects prefers-reduced-motion (simple fade only)
   ========================================================================== */

(function (global) {
  'use strict';

  var MAX_STICKERS = 12;
  var COMBO_WINDOW_MS = 680;
  var MOVE_THRESHOLD_PX = 10;
  var EDGE_MARGIN = 12;
  var FLOAT_UP_PX = 58;

  var PALETTE = [
    { cls: 'tap-sticker--yellow', hex: '#FFE135' },
    { cls: 'tap-sticker--blue', hex: '#1E40AF' },
    { cls: 'tap-sticker--green', hex: '#15803D' },
    { cls: 'tap-sticker--white', hex: '#FFFFFF' }
  ];

  var PARTICLE_COLORS = ['#FFE135', '#1E40AF', '#15803D', '#A83E1B', '#FFFFFF'];

  var STAR_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<polygon points="12,2 15.1,8.5 22,9.5 17,14.4 18.2,21.3 12,18 5.8,21.3 7,14.4 2,9.5 8.9,8.5" ' +
        'fill="{FILL}" stroke="#111111" stroke-width="2.2" stroke-linejoin="round"/>' +
    '</svg>';

  var GIFT_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<rect x="3" y="9" width="18" height="12" rx="2" fill="{FILL}" stroke="#111111" stroke-width="2.2"/>' +
      '<rect x="2" y="6" width="20" height="4" rx="1" fill="#FFFFFF" stroke="#111111" stroke-width="2"/>' +
      '<rect x="10.5" y="6" width="3" height="15" fill="#111111"/>' +
      '<path d="M12 6 C9.5 2, 6.5 2.5, 7.5 5.2 Z" fill="#FFE135" stroke="#111111" stroke-width="1.6"/>' +
      '<path d="M12 6 C14.5 2, 17.5 2.5, 16.5 5.2 Z" fill="#FFE135" stroke="#111111" stroke-width="1.6"/>' +
    '</svg>';

  var layer = null;
  var activeStickers = [];
  var lastTapTime = 0;
  var comboCount = 0;
  var activePointer = null;

  function prefersReducedMotion() {
    return global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function ensureLayer() {
    if (layer && layer.parentNode) return layer;
    layer = document.createElement('div');
    layer.className = 'tap-effect-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    return layer;
  }

  function removeNode(node) {
    if (node && node.parentNode) node.parentNode.removeChild(node);
  }

  function trackSticker(el, onCleanup) {
    activeStickers.push({ el: el, cleanup: onCleanup });
    while (activeStickers.length > MAX_STICKERS) {
      var oldest = activeStickers.shift();
      if (oldest) {
        if (typeof oldest.cleanup === 'function') oldest.cleanup();
        removeNode(oldest.el);
      }
    }
  }

  function untrackSticker(el) {
    for (var i = 0; i < activeStickers.length; i++) {
      if (activeStickers[i].el === el) {
        activeStickers.splice(i, 1);
        break;
      }
    }
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function clampPosition(x, y, el, targetScale, floatPx) {
    // offsetWidth/offsetHeight measure true unscaled box size even before transform animations start
    var halfW = ((el.offsetWidth || 120) * targetScale) / 2 + 8;
    var halfH = ((el.offsetHeight || 44) * targetScale) / 2 + 8;
    var vw = global.innerWidth || document.documentElement.clientWidth;
    var vh = global.innerHeight || document.documentElement.clientHeight;

    var minX = EDGE_MARGIN + halfW;
    var maxX = Math.max(minX, vw - EDGE_MARGIN - halfW);
    var minY = EDGE_MARGIN + halfH + floatPx;
    var maxY = Math.max(minY, vh - EDGE_MARGIN - halfH);

    return {
      x: Math.min(Math.max(x, minX), maxX),
      y: Math.min(Math.max(y, minY), maxY)
    };
  }

  function spawnShockwave(x, y, container) {
    var ring = document.createElement('span');
    ring.className = 'tap-shockwave';
    ring.style.left = x + 'px';
    ring.style.top = y + 'px';
    container.appendChild(ring);

    if (global.gsap) {
      global.gsap.fromTo(
        ring,
        { xPercent: -50, yPercent: -50, scale: 0.2, opacity: 0.95 },
        {
          xPercent: -50,
          yPercent: -50,
          scale: 2.35,
          opacity: 0,
          duration: 0.56,
          ease: 'power2.out',
          onComplete: function () { removeNode(ring); }
        }
      );
    } else if (ring.animate) {
      var anim = ring.animate(
        [
          { transform: 'translate3d(-50%, -50%, 0) scale(0.2)', opacity: 0.95 },
          { transform: 'translate3d(-50%, -50%, 0) scale(2.35)', opacity: 0 }
        ],
        { duration: 560, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
      );
      anim.onfinish = function () { removeNode(ring); };
    } else {
      removeNode(ring);
    }
  }

  function spawnParticles(x, y, container) {
    var isMobile = (global.innerWidth || 1024) < 640;
    var count = isMobile ? Math.floor(randomBetween(6, 8)) : Math.floor(randomBetween(6, 11));
    var types = ['square', 'star', 'gift'];

    for (var i = 0; i < count; i++) {
      var type = types[i % 3 === 0 ? 0 : (i % 3 === 1 ? 1 : 2)];
      var color = PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)];
      var p = document.createElement('span');
      p.className = 'tap-particle tap-particle--' + type;
      p.style.left = x + 'px';
      p.style.top = y + 'px';

      if (type === 'square') {
        var sz = Math.round(randomBetween(10, 15));
        p.style.width = sz + 'px';
        p.style.height = sz + 'px';
        p.style.backgroundColor = color;
      } else if (type === 'star') {
        p.innerHTML = STAR_SVG.replace('{FILL}', color);
      } else {
        p.innerHTML = GIFT_SVG.replace('{FILL}', color === '#FFFFFF' ? '#FFE135' : color);
      }

      container.appendChild(p);

      var angle = (Math.PI * 2 * i) / count + randomBetween(-0.35, 0.35);
      var dist = randomBetween(isMobile ? 42 : 55, isMobile ? 96 : 132);
      var peakX = Math.cos(angle) * dist * 0.65;
      var peakY = Math.sin(angle) * dist * 0.72 - randomBetween(24, 52);
      var endX = Math.cos(angle) * dist;
      var endY = peakY + randomBetween(68, 122); // Gravity pull
      var spin = randomBetween(-220, 220);
      var dur = randomBetween(0.62, 0.88);

      animateParticle(p, peakX, peakY, endX, endY, spin, dur);
    }
  }

  function animateParticle(p, peakX, peakY, endX, endY, spin, dur) {
    if (global.gsap) {
      var tl = global.gsap.timeline({ onComplete: function () { removeNode(p); } });
      tl.fromTo(
        p,
        { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 0.4, rotation: 0, opacity: 1 },
        { xPercent: -50, yPercent: -50, x: peakX, y: peakY, scale: 1.05, rotation: spin * 0.45, duration: dur * 0.42, ease: 'power2.out' }
      ).to(
        p,
        { xPercent: -50, yPercent: -50, x: endX, y: endY, scale: 0.35, rotation: spin, opacity: 0, duration: dur * 0.58, ease: 'power2.in' }
      );
    } else if (p.animate) {
      var anim = p.animate(
        [
          { transform: 'translate3d(-50%, -50%, 0) scale(0.4) rotate(0deg)', opacity: 1, offset: 0 },
          {
            transform: 'translate3d(calc(-50% + ' + peakX.toFixed(1) + 'px), calc(-50% + ' + peakY.toFixed(1) + 'px), 0) scale(1.05) rotate(' + (spin * 0.45).toFixed(0) + 'deg)',
            opacity: 1,
            offset: 0.42
          },
          {
            transform: 'translate3d(calc(-50% + ' + endX.toFixed(1) + 'px), calc(-50% + ' + endY.toFixed(1) + 'px), 0) scale(0.35) rotate(' + spin.toFixed(0) + 'deg)',
            opacity: 0,
            offset: 1
          }
        ],
        { duration: Math.round(dur * 1000), easing: 'linear', fill: 'forwards' }
      );
      anim.onfinish = function () { removeNode(p); };
    } else {
      removeNode(p);
    }
  }

  function spawnSticker(rawX, rawY) {
    var container = ensureLayer();
    var now = Date.now();
    if (now - lastTapTime <= COMBO_WINDOW_MS) {
      comboCount += 1;
    } else {
      comboCount = 1;
    }
    lastTapTime = now;

    var reduced = prefersReducedMotion();
    var comboScale = reduced ? 1 : (1 + Math.min(comboCount - 1, 6) * 0.11);
    var label = comboCount > 1 ? ('GIFTS x' + comboCount + '!') : 'GIFTS!';
    var palette = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    var rot = reduced ? 0 : randomBetween(-13, 13);

    var sticker = document.createElement('div');
    sticker.className = 'tap-sticker ' + palette.cls;
    sticker.textContent = label;
    sticker.style.left = '-999px';
    sticker.style.top = '-999px';
    container.appendChild(sticker);

    var pos = clampPosition(rawX, rawY, sticker, comboScale * 1.18, reduced ? 0 : FLOAT_UP_PX);
    sticker.style.left = pos.x + 'px';
    sticker.style.top = pos.y + 'px';

    if (!reduced) {
      spawnShockwave(pos.x, pos.y, container);
      spawnParticles(pos.x, pos.y, container);
    }

    var activeAnim = null;
    var activeTl = null;
    var finished = false;

    var cleanup = function () {
      if (finished) return;
      finished = true;
      if (activeTl) activeTl.kill();
      if (activeAnim) activeAnim.cancel();
      untrackSticker(sticker);
      removeNode(sticker);
    };

    trackSticker(sticker, cleanup);

    // Reduced motion: simple clean fade in & out
    if (reduced) {
      if (global.gsap) {
        activeTl = global.gsap.timeline({ onComplete: cleanup });
        activeTl.fromTo(sticker, { xPercent: -50, yPercent: -50, scale: 1, opacity: 0 }, { xPercent: -50, yPercent: -50, opacity: 1, duration: 0.18, ease: 'power1.out' })
                .to(sticker, { opacity: 0, duration: 0.42, delay: 0.25, ease: 'power1.in' });
      } else if (sticker.animate) {
        activeAnim = sticker.animate(
          [
            { transform: 'translate3d(-50%, -50%, 0) scale(1)', opacity: 0, offset: 0 },
            { transform: 'translate3d(-50%, -50%, 0) scale(1)', opacity: 1, offset: 0.2 },
            { transform: 'translate3d(-50%, -50%, 0) scale(1)', opacity: 1, offset: 0.55 },
            { transform: 'translate3d(-50%, -50%, 0) scale(1)', opacity: 0, offset: 1 }
          ],
          { duration: 750, easing: 'ease-in-out', fill: 'forwards' }
        );
        activeAnim.onfinish = cleanup;
      } else {
        setTimeout(cleanup, 700);
      }
      return;
    }

    // Full neo-brutalist spring-in -> float + wobble -> shrink & fade out (~900ms)
    var wobbleSign = Math.random() < 0.5 ? -1 : 1;
    var peakScale = comboScale * 1.18;
    var settleScale = comboScale;

    if (global.gsap) {
      activeTl = global.gsap.timeline({ onComplete: cleanup });
      activeTl
        .fromTo(
          sticker,
          { xPercent: -50, yPercent: -50, scale: 0, opacity: 0, y: 0, rotation: rot - wobbleSign * 10 },
          { xPercent: -50, yPercent: -50, scale: peakScale, opacity: 1, y: -12, rotation: rot + wobbleSign * 5, duration: 0.2, ease: 'back.out(2.2)' }
        )
        .to(
          sticker,
          { xPercent: -50, yPercent: -50, scale: settleScale, y: -28, rotation: rot - wobbleSign * 7, duration: 0.18, ease: 'sine.inOut' }
        )
        .to(
          sticker,
          { xPercent: -50, yPercent: -50, scale: settleScale, y: -44, rotation: rot + wobbleSign * 5, duration: 0.2, ease: 'sine.inOut' }
        )
        .to(
          sticker,
          { xPercent: -50, yPercent: -50, scale: 0.25, y: -FLOAT_UP_PX, rotation: rot - wobbleSign * 4, opacity: 0, duration: 0.32, ease: 'power3.in' }
        );
    } else if (sticker.animate) {
      activeAnim = sticker.animate(
        [
          {
            transform: 'translate3d(-50%, -50%, 0) scale(0) rotate(' + (rot - wobbleSign * 10).toFixed(1) + 'deg)',
            opacity: 0,
            offset: 0
          },
          {
            transform: 'translate3d(-50%, calc(-50% - 12px), 0) scale(' + peakScale.toFixed(2) + ') rotate(' + (rot + wobbleSign * 5).toFixed(1) + 'deg)',
            opacity: 1,
            offset: 0.22
          },
          {
            transform: 'translate3d(-50%, calc(-50% - 28px), 0) scale(' + settleScale.toFixed(2) + ') rotate(' + (rot - wobbleSign * 7).toFixed(1) + 'deg)',
            opacity: 1,
            offset: 0.44
          },
          {
            transform: 'translate3d(-50%, calc(-50% - 44px), 0) scale(' + settleScale.toFixed(2) + ') rotate(' + (rot + wobbleSign * 5).toFixed(1) + 'deg)',
            opacity: 1,
            offset: 0.66
          },
          {
            transform: 'translate3d(-50%, calc(-50% - ' + FLOAT_UP_PX + 'px), 0) scale(0.25) rotate(' + (rot - wobbleSign * 4).toFixed(1) + 'deg)',
            opacity: 0,
            offset: 1
          }
        ],
        { duration: 900, easing: 'linear', fill: 'forwards' }
      );
      activeAnim.onfinish = cleanup;
    } else {
      setTimeout(cleanup, 900);
    }
  }

  function clearTrackingListeners() {
    document.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('pointerup', onPointerUp);
    document.removeEventListener('pointercancel', onPointerCancel);
    activePointer = null;
  }

  function onPointerMove(e) {
    if (!activePointer || e.pointerId !== activePointer.id) return;
    var dx = e.clientX - activePointer.x;
    var dy = e.clientY - activePointer.y;
    if (dx * dx + dy * dy >= MOVE_THRESHOLD_PX * MOVE_THRESHOLD_PX) {
      activePointer.moved = true;
    }
  }

  function onPointerUp(e) {
    if (!activePointer || e.pointerId !== activePointer.id) return;
    var p = activePointer;
    clearTrackingListeners();
    if (!p.moved) {
      spawnSticker(e.clientX, e.clientY);
    }
  }

  function onPointerCancel(e) {
    if (!activePointer || e.pointerId !== activePointer.id) return;
    clearTrackingListeners();
  }

  // Single persistent pointerdown listener on document (works for mouse & touch)
  function onPointerDown(e) {
    // Only primary mouse button (touch/pen always have button 0 or -1)
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    // Ignore previous unfinished pointer tracking if multi-touch occurs
    if (activePointer) clearTrackingListeners();

    activePointer = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false
    };

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('pointercancel', onPointerCancel, { passive: true });
  }

  function init() {
    if (global.__sumitTapInit) return;
    global.__sumitTapInit = true;
    ensureLayer();
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    global.addEventListener('blur', clearTrackingListeners);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
