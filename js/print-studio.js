/* ==========================================================================
   Sumit Gifts — Interactive Custom Print Studio
   Morphs the SVG silhouette between T-Shirt, Ceramic/Magic Mug & Photo Frame,
   supports live photo upload + drag-drop + presets + zoom + Magic Mug toggle.
   ========================================================================== */

(function (global) {
  'use strict';

  var SHAPES = {
    tshirts: {
      path: 'M92,46 L130,36 Q160,72 190,36 L228,46 L296,102 L262,148 L226,120 L226,282 L94,282 L94,120 L58,148 L24,102 Z',
      fill: '#FFFFFF',
      badge: 'LIVE MOCKUP // TEE',
      printRect: { x: 114, y: 106, w: 92, h: 106, rx: 4 },
      clipId: 'url(#clip-tshirts)'
    },
    mugs: {
      path: 'M78,100 L218,100 L218,242 Q218,266 194,266 L102,266 Q78,266 78,242 Z',
      fill: '#FFFFFF',
      badge: 'LIVE MOCKUP // MUG',
      printRect: { x: 92, y: 122, w: 112, h: 96, rx: 6 },
      clipId: 'url(#clip-mugs)'
    },
    photos: {
      path: 'M46,36 L274,36 L274,284 L46,284 Z',
      fill: '#1E40AF',
      badge: 'LIVE MOCKUP // FRAME',
      printRect: { x: 78, y: 68, w: 164, h: 156, rx: 2 },
      clipId: 'url(#clip-photos)'
    }
  };

  // Sample evenly spaced points from an SVG path so any two shapes morph smoothly
  function samplePath(d, count) {
    var ns = 'http://www.w3.org/2000/svg';
    var p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    var len = p.getTotalLength();
    var pts = [];
    for (var i = 0; i < count; i++) {
      var pt = p.getPointAtLength((i / count) * len);
      pts.push({ x: pt.x, y: pt.y });
    }
    return pts;
  }

  function pointsToPath(pts) {
    var d = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1);
    for (var i = 1; i < pts.length; i++) {
      d += ' L' + pts[i].x.toFixed(1) + ',' + pts[i].y.toFixed(1);
    }
    return d + ' Z';
  }

  var state = {
    surface: 'tshirts',
    preset: 'bolt',
    uploadedName: '',
    uploadedUrl: '',
    zoom: 1,
    magicCold: false
  };

  var morphTween = null;
  var sampledCache = {};
  var SAMPLES = 72;

  function getSamples(surface) {
    if (!sampledCache[surface]) {
      sampledCache[surface] = samplePath(SHAPES[surface].path, SAMPLES);
    }
    return sampledCache[surface];
  }

  function updateArtworkTransform() {
    var img = document.getElementById('mockup-user-photo');
    var rect = SHAPES[state.surface].printRect;
    if (!img) return;
    var w = rect.w * state.zoom;
    var h = rect.h * state.zoom;
    img.setAttribute('x', String(rect.x - (w - rect.w) / 2));
    img.setAttribute('y', String(rect.y - (h - rect.h) / 2));
    img.setAttribute('width', String(w));
    img.setAttribute('height', String(h));

    // Also scale preset artwork groups around print center
    var cx = rect.x + rect.w / 2;
    var cy = rect.y + rect.h / 2;
    ['bolt', 'match', 'sunset'].forEach(function (name) {
      var g = document.getElementById('preset-art-' + name);
      if (g) {
        g.setAttribute('transform', 'translate(' + cx + ' ' + cy + ') scale(' + state.zoom + ') translate(-160 -158)');
      }
    });
  }

  function updateMagicCover() {
    var cover = document.getElementById('mockup-magic-cover');
    var toggle = document.getElementById('magic-mug-toggle');
    if (!cover || !toggle) return;
    var show = state.surface === 'mugs' && state.magicCold;
    toggle.setAttribute('aria-pressed', state.magicCold ? 'true' : 'false');
    toggle.querySelector('span:last-child').textContent = state.magicCold ? 'Pour Hot Tea!' : 'Magic Mug Mode';
    if (global.gsap) {
      global.gsap.to(cover, { opacity: show ? 0.92 : 0, duration: 0.45, ease: 'power2.inOut' });
    } else {
      cover.setAttribute('opacity', show ? '0.92' : '0');
    }
  }

  function setSurface(target) {
    if (!SHAPES[target]) return;
    var prev = state.surface;
    state.surface = target;

    var cfg = SHAPES[target];
    var basePath = document.getElementById('mockup-base-shape');
    var badge = document.getElementById('studio-surface-badge');
    var mugHandle = document.getElementById('mockup-mug-handle');
    var mugRim = document.getElementById('mockup-mug-rim');
    var teeCollar = document.getElementById('mockup-tee-collar');
    var frameMat = document.getElementById('mockup-frame-mat');
    var frameCap = document.getElementById('mockup-frame-caption');
    var printBorder = document.getElementById('mockup-print-border');
    var clipGroup = document.getElementById('mockup-artwork-clip');
    var magicToggle = document.getElementById('magic-mug-toggle');

    if (badge) badge.textContent = cfg.badge;
    if (magicToggle) magicToggle.hidden = target !== 'mugs';
    if (clipGroup) clipGroup.setAttribute('clip-path', cfg.clipId);

    // Update print border rect
    if (printBorder) {
      printBorder.setAttribute('x', cfg.printRect.x);
      printBorder.setAttribute('y', cfg.printRect.y);
      printBorder.setAttribute('width', cfg.printRect.w);
      printBorder.setAttribute('height', cfg.printRect.h);
      printBorder.setAttribute('rx', cfg.printRect.rx);
    }

    // Morph main silhouette path
    if (basePath) {
      if (morphTween) morphTween.kill();
      var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (global.gsap && !reduce && prev !== target) {
        var fromPts = getSamples(prev);
        var toPts = getSamples(target);
        var proxy = { t: 0 };
        morphTween = global.gsap.to(proxy, {
          t: 1,
          duration: 0.56,
          ease: 'elastic.out(1, 0.72)',
          onUpdate: function () {
            var cur = new Array(SAMPLES);
            for (var i = 0; i < SAMPLES; i++) {
              cur[i] = {
                x: fromPts[i].x + (toPts[i].x - fromPts[i].x) * proxy.t,
                y: fromPts[i].y + (toPts[i].y - fromPts[i].y) * proxy.t
              };
            }
            basePath.setAttribute('d', pointsToPath(cur));
          }
        });
        global.gsap.to(basePath, { attr: { fill: cfg.fill }, duration: 0.35 });
      } else {
        basePath.setAttribute('d', cfg.path);
        basePath.setAttribute('fill', cfg.fill);
      }
    }

    // Toggle secondary SVG details smoothly
    var toggleEl = function (el, show, extra) {
      if (!el) return;
      if (global.gsap) {
        global.gsap.to(el, Object.assign({ opacity: show ? 1 : 0, duration: 0.28 }, extra || {}));
      } else {
        el.setAttribute('opacity', show ? '1' : '0');
      }
    };

    toggleEl(mugHandle, target === 'mugs', {
      scale: target === 'mugs' ? 1 : 0.75,
      svgOrigin: '214 166'
    });
    toggleEl(mugRim, target === 'mugs');
    toggleEl(teeCollar, target === 'tshirts');
    toggleEl(frameMat, target === 'photos');
    toggleEl(frameCap, target === 'photos');

    updateArtworkTransform();
    updateMagicCover();

    // Update active tab styles & panels
    document.querySelectorAll('.studio-tab').forEach(function (tab) {
      var active = tab.getAttribute('data-print-tab') === target;
      tab.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    document.querySelectorAll('.print-panel').forEach(function (panel) {
      var isTarget = panel.id === 'panel-' + target;
      if (isTarget) {
        panel.removeAttribute('hidden');
        if (global.gsap) {
          global.gsap.fromTo(panel, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' });
        }
      } else {
        panel.setAttribute('hidden', '');
      }
    });
  }

  function applyPreset(presetName) {
    state.preset = presetName;
    state.uploadedUrl = '';
    state.uploadedName = '';

    var img = document.getElementById('mockup-user-photo');
    var clearBtn = document.getElementById('photo-clear-btn');
    var status = document.getElementById('studio-photo-status');

    if (img) {
      img.setAttribute('opacity', '0');
      img.setAttribute('href', '');
    }
    if (clearBtn) clearBtn.hidden = true;

    ['bolt', 'match', 'sunset'].forEach(function (name) {
      var g = document.getElementById('preset-art-' + name);
      if (g) g.setAttribute('opacity', name === presetName ? '1' : '0');
    });

    document.querySelectorAll('.preset-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-preset') === presetName);
    });

    if (status) status.textContent = 'Preset: ' + presetName.charAt(0).toUpperCase() + presetName.slice(1);
    updateArtworkTransform();
  }

  function handleFile(file) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) {
      if (global.SUMIT_CART) global.SUMIT_CART.showToast('Please select an image file (JPG, PNG, WebP)');
      return;
    }

    var reader = new FileReader();
    reader.onload = function (ev) {
      state.uploadedUrl = ev.target.result;
      state.uploadedName = file.name.slice(0, 18);

      var img = document.getElementById('mockup-user-photo');
      var clearBtn = document.getElementById('photo-clear-btn');
      var status = document.getElementById('studio-photo-status');

      ['bolt', 'match', 'sunset'].forEach(function (name) {
        var g = document.getElementById('preset-art-' + name);
        if (g) g.setAttribute('opacity', '0');
      });

      if (img) {
        img.setAttribute('href', state.uploadedUrl);
        img.setAttribute('opacity', '1');
      }
      if (clearBtn) clearBtn.hidden = false;
      document.querySelectorAll('.preset-btn').forEach(function (btn) {
        btn.classList.remove('is-active');
      });
      if (status) status.textContent = 'Photo: ' + state.uploadedName;
      updateArtworkTransform();

      // Turn off cold magic cover briefly so user sees their photo right away!
      if (state.surface === 'mugs' && state.magicCold) {
        state.magicCold = false;
        updateMagicCover();
      }

      if (global.SUMIT_CART) global.SUMIT_CART.showToast('Live preview updated!');
    };
    reader.readAsDataURL(file);
  }

  function getCustomLabel() {
    if (state.uploadedName) return 'Custom Photo: ' + state.uploadedName;
    return 'Preset: ' + state.preset.charAt(0).toUpperCase() + state.preset.slice(1);
  }

  function init() {
    // Tab click handlers
    document.querySelectorAll('.studio-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        setSurface(tab.getAttribute('data-print-tab'));
      });
    });

    // Presets
    document.querySelectorAll('.preset-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyPreset(btn.getAttribute('data-preset'));
      });
    });

    // File upload
    var input = document.getElementById('photo-upload-input');
    if (input) {
      input.addEventListener('change', function (e) {
        if (e.target.files && e.target.files[0]) {
          handleFile(e.target.files[0]);
        }
      });
    }

    // Clear button
    var clearBtn = document.getElementById('photo-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (input) input.value = '';
        applyPreset('bolt');
      });
    }

    // Drag & Drop zone
    var dropzone = document.getElementById('studio-dropzone');
    if (dropzone) {
      ['dragenter', 'dragover'].forEach(function (evName) {
        dropzone.addEventListener(evName, function (e) {
          e.preventDefault();
          dropzone.classList.add('is-dragover');
        });
      });
      ['dragleave', 'drop'].forEach(function (evName) {
        dropzone.addEventListener(evName, function (e) {
          e.preventDefault();
          dropzone.classList.remove('is-dragover');
        });
      });
      dropzone.addEventListener('drop', function (e) {
        var files = e.dataTransfer && e.dataTransfer.files;
        if (files && files[0]) handleFile(files[0]);
      });
    }

    // Zoom slider
    var zoomInput = document.getElementById('photo-zoom');
    var zoomVal = document.getElementById('photo-zoom-val');
    if (zoomInput) {
      zoomInput.addEventListener('input', function () {
        state.zoom = parseFloat(zoomInput.value) || 1;
        if (zoomVal) zoomVal.textContent = Math.round(state.zoom * 100) + '%';
        updateArtworkTransform();
      });
    }

    // Magic Mug toggle
    var magicToggle = document.getElementById('magic-mug-toggle');
    if (magicToggle) {
      magicToggle.addEventListener('click', function () {
        state.magicCold = !state.magicCold;
        updateMagicCover();
      });
    }

    updateArtworkTransform();
  }

  global.SUMIT_STUDIO = {
    init: init,
    setSurface: setSurface,
    getCustomLabel: getCustomLabel
  };
})(window);
