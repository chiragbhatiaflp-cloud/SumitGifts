/* ==========================================================================
   Sumit Gifts — GSAP ScrollTrigger, Lenis Smooth Scroll, Preloader & Micro-FX
   ========================================================================== */

(function (global) {
  'use strict';

  var prefersReduced = function () {
    return global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  /* ------------------------------------------------------------------------
     Helper: Split text into words + chars while keeping screen readers happy
     ------------------------------------------------------------------------ */
  function splitTextChars(el, wordClass, charClass) {
    if (!el || el.dataset.splitDone) return [];
    var original = el.textContent.trim();
    el.setAttribute('aria-label', original);
    el.dataset.splitDone = '1';
    el.innerHTML = '';

    var chars = [];
    var words = original.split(/\s+/);
    words.forEach(function (word, wi) {
      var wSpan = document.createElement('span');
      wSpan.className = wordClass;
      wSpan.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < word.length; i++) {
        var cSpan = document.createElement('span');
        cSpan.className = charClass;
        cSpan.textContent = word[i];
        wSpan.appendChild(cSpan);
        chars.push(cSpan);
      }
      el.appendChild(wSpan);
      if (wi < words.length - 1) {
        el.appendChild(document.createTextNode(' '));
      }
    });
    return chars;
  }

  /* ------------------------------------------------------------------------
     1. Preloader: Shaking Gift Box -> Lid Pops -> Confetti Burst -> Reveal
     ------------------------------------------------------------------------ */
  function runPreloader(onComplete) {
    var preloader = document.getElementById('preloader');
    var skipBtn = document.getElementById('preloader-skip');
    var box = document.getElementById('preloader-box');
    var lid = document.getElementById('preloader-lid');
    var confettiWrap = document.getElementById('preloader-confetti');

    function finish() {
      clearTimeout(global.__preloaderFailsafe);
      document.documentElement.classList.remove('preloader-active');
      document.body.classList.remove('preloader-lock');
      if (preloader) preloader.style.display = 'none';
      if (typeof onComplete === 'function') onComplete();
    }

    if (!preloader || !document.documentElement.classList.contains('preloader-active') || prefersReduced()) {
      finish();
      return;
    }

    document.body.classList.add('preloader-lock');
    if (skipBtn) skipBtn.addEventListener('click', finish, { once: true });

    if (!global.gsap) {
      setTimeout(finish, 900);
      return;
    }

    // Create chunky geometric confetti pieces
    var colors = ['#1E40AF', '#15803D', '#A83E1B', '#FFFFFF', '#FFE135'];
    var pieces = [];
    if (confettiWrap) {
      for (var i = 0; i < 32; i++) {
        var el = document.createElement('span');
        el.className = 'confetti-piece';
        el.style.background = colors[i % colors.length];
        el.style.width = (8 + (i % 3) * 5) + 'px';
        el.style.height = (8 + ((i + 1) % 3) * 4) + 'px';
        el.style.opacity = '0';
        confettiWrap.appendChild(el);
        pieces.push(el);
      }
    }

    var tl = global.gsap.timeline({ onComplete: finish });
    tl.to(box, { rotation: -7, x: -5, duration: 0.08, ease: 'power1.inOut' })
      .to(box, { rotation: 7, x: 5, duration: 0.08, ease: 'power1.inOut', repeat: 4, yoyo: true })
      .to(box, { scaleY: 0.88, scaleX: 1.08, rotation: 0, x: 0, duration: 0.14, ease: 'power2.out' })
      .to(lid, { y: -96, x: -24, rotation: -38, duration: 0.38, ease: 'back.out(1.9)' }, 'pop')
      .to(box, { scaleY: 1.05, scaleX: 0.96, duration: 0.2, ease: 'back.out(2)' }, 'pop')
      .add(function () {
        pieces.forEach(function (p) {
          var angle = Math.random() * Math.PI * 2;
          var dist = 120 + Math.random() * 280;
          global.gsap.fromTo(
            p,
            { x: 0, y: -20, opacity: 1, scale: 0.6, rotation: 0 },
            {
              x: Math.cos(angle) * dist,
              y: Math.sin(angle) * dist - 60,
              rotation: (Math.random() - 0.5) * 720,
              scale: 1,
              opacity: 0,
              duration: 0.9 + Math.random() * 0.4,
              ease: 'power3.out'
            }
          );
        });
      }, 'pop')
      .to(preloader, { yPercent: -100, duration: 0.52, ease: 'power4.inOut' }, '+=0.32');
  }

  /* ------------------------------------------------------------------------
     2. Smooth Scroll (Lenis) + ScrollTrigger Sync
     ------------------------------------------------------------------------ */
  function initLenis() {
    if (prefersReduced() || !global.Lenis) return null;
    try {
      var lenis = new global.Lenis({
        duration: 1.05,
        easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
        smoothWheel: true,
        touchMultiplier: 1.2
      });
      global.__lenis = lenis;

      if (global.gsap && global.ScrollTrigger) {
        lenis.on('scroll', global.ScrollTrigger.update);
        global.gsap.ticker.add(function (time) {
          lenis.raf(time * 1000);
        });
        global.gsap.ticker.lagSmoothing(0);
      } else {
        var raf = function (time) {
          lenis.raf(time);
          requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
      }

      // Smooth anchor links
      document.querySelectorAll('a[href^="#"]').forEach(function (link) {
        link.addEventListener('click', function (e) {
          var id = link.getAttribute('href');
          if (!id || id === '#') return;
          var target = document.querySelector(id);
          if (target) {
            e.preventDefault();
            lenis.scrollTo(target, { offset: -72 });
            // Close mobile nav if open
            var mobileNav = document.getElementById('mobile-nav');
            var menuBtn = document.getElementById('menu-button');
            if (mobileNav && !mobileNav.hidden) {
              mobileNav.hidden = true;
              if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
            }
          }
        });
      });

      return lenis;
    } catch (e) {
      return null;
    }
  }

  /* ------------------------------------------------------------------------
     3. Header Shrink, Scroll Progress Bar, Active Nav & Mobile Menu
     ------------------------------------------------------------------------ */
  function initHeader() {
    var header = document.getElementById('site-header');
    var bar = document.getElementById('scroll-progress');
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('[data-nav-link]'));
    var menuBtn = document.getElementById('menu-button');
    var mobileNav = document.getElementById('mobile-nav');

    if (menuBtn && mobileNav) {
      menuBtn.addEventListener('click', function () {
        var open = mobileNav.hidden;
        mobileNav.hidden = !open;
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    var onScroll = function () {
      var y = global.scrollY || global.pageYOffset || 0;
      if (header) header.classList.toggle('is-scrolled', y > 40);
      if (bar) {
        var max = Math.max(document.documentElement.scrollHeight - global.innerHeight, 1);
        var ratio = Math.min(Math.max(y / max, 0), 1);
        bar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      }
    };
    global.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Active section highlight
    var sections = ['toys', 'essentials', 'sports', 'printing', 'about']
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);

    if ('IntersectionObserver' in global && sections.length) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var activeId = '#' + entry.target.id;
            navLinks.forEach(function (link) {
              link.classList.toggle('is-active', link.getAttribute('href') === activeId);
            });
          }
        });
      }, { rootMargin: '-35% 0px -50% 0px', threshold: 0.05 });

      sections.forEach(function (sec) { io.observe(sec); });
    }
  }

  /* ------------------------------------------------------------------------
     4. Micro-Interactions: Magnetic Buttons, Ripple Clicks, Custom Cursor, Tilt
     ------------------------------------------------------------------------ */
  function initMicroInteractions() {
    // Ripple clicks on chunky buttons (skip .cart-btn because it has overflow: visible for badge)
    document.addEventListener('pointerdown', function (e) {
      var btn = e.target.closest('.chunky-btn');
      if (!btn || btn.disabled || btn.classList.contains('cart-btn')) return;
      var rect = btn.getBoundingClientRect();
      var size = Math.max(rect.width, rect.height);
      var wave = document.createElement('span');
      wave.className = 'ripple-wave';
      wave.style.width = size + 'px';
      wave.style.height = size + 'px';
      wave.style.left = (e.clientX - rect.left - size / 2) + 'px';
      wave.style.top = (e.clientY - rect.top - size / 2) + 'px';
      btn.appendChild(wave);
      setTimeout(function () { wave.remove(); }, 540);
    });

    if (prefersReduced()) return;

    var isFinePointer = global.matchMedia && global.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isFinePointer) return;

    // Magnetic buttons
    document.querySelectorAll('.magnetic').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.18;
        el.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function () {
        el.style.transform = '';
      });
    });

    // 3D Tilt + glare on department cards
    document.querySelectorAll('.tilt-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        var rx = (0.5 - py) * 12;
        var ry = (px - 0.5) * 12;
        card.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-4px)';
        card.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', function () {
        card.style.transform = '';
      });
    });

    // Custom Cursor
    var cursor = document.getElementById('custom-cursor');
    var ring = document.getElementById('cursor-ring');
    var dot = document.getElementById('cursor-dot');
    var labelEl = document.getElementById('cursor-label');
    if (!cursor || !ring || !dot) return;

    var mx = -100, my = -100, rx = -100, ry = -100;
    document.addEventListener('pointermove', function (e) {
      mx = e.clientX;
      my = e.clientY;
      cursor.classList.add('is-visible');
      dot.style.left = mx + 'px';
      dot.style.top = my + 'px';

      var target = e.target.closest('[data-cursor-label], a, button');
      if (target) {
        var lbl = target.getAttribute('data-cursor-label');
        if (lbl) {
          cursor.classList.add('is-label');
          cursor.classList.remove('is-hover');
          if (labelEl) labelEl.textContent = lbl;
        } else {
          cursor.classList.add('is-hover');
          cursor.classList.remove('is-label');
          if (labelEl) labelEl.textContent = '';
        }
      } else {
        cursor.classList.remove('is-hover', 'is-label');
        if (labelEl) labelEl.textContent = '';
      }
    }, { passive: true });

    document.addEventListener('pointerleave', function () {
      cursor.classList.remove('is-visible');
    });

    var loopCursor = function () {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      ring.style.left = rx.toFixed(1) + 'px';
      ring.style.top = ry.toFixed(1) + 'px';
      requestAnimationFrame(loopCursor);
    };
    requestAnimationFrame(loopCursor);
  }

  /* ------------------------------------------------------------------------
     5. GSAP Scroll Animations (Hero, Departments, Print Studio, Sports, Toys/Essentials, Footer)
     ------------------------------------------------------------------------ */
  function initHeroEntrance() {
    var heading = document.querySelector('[data-split-hero]');
    if (!heading || !global.gsap || prefersReduced()) return;
    var chars = splitTextChars(heading, 'hero__word', 'hero__char');
    global.gsap.from(chars, {
      y: -64,
      opacity: 0,
      rotation: function (i) { return (i % 2 === 0 ? -8 : 8); },
      duration: 0.72,
      stagger: 0.022,
      ease: 'bounce.out',
      clearProps: 'transform'
    });
    global.gsap.from('.hero__desc, .hero__ctas, .hero__chips', {
      y: 22,
      opacity: 0,
      duration: 0.55,
      stagger: 0.08,
      delay: 0.25,
      ease: 'power2.out',
      clearProps: 'transform'
    });
    global.gsap.from('#hero-frame', {
      y: 36,
      rotation: 2.5,
      opacity: 0,
      duration: 0.65,
      delay: 0.18,
      ease: 'back.out(1.4)',
      clearProps: 'transform'
    });
  }

  function initScrollAnimations() {
    if (!global.gsap || !global.ScrollTrigger || prefersReduced()) return;
    var gsap = global.gsap;
    var ScrollTrigger = global.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);
    if (global.MotionPathPlugin) gsap.registerPlugin(global.MotionPathPlugin);

    // 3D Flip-in for Department cards
    gsap.from('.dept-card', {
      rotateY: 28,
      y: 36,
      opacity: 0,
      duration: 0.65,
      stagger: 0.09,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: '#departments',
        start: 'top 78%',
        once: true
      }
    });

    // Desktop-only Pinned Horizontal Scroll for Departments & Pinned Print Studio
    var mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', function () {
      var deptSec = document.getElementById('departments');
      var track = document.getElementById('dept-track');
      var viewport = document.getElementById('dept-viewport');
      var progFill = document.getElementById('dept-progress-fill');
      var counter = document.getElementById('dept-counter');

      if (deptSec && track && viewport) {
        deptSec.classList.add('is-pinned');
        var getScrollDist = function () {
          return Math.max(track.scrollWidth - viewport.clientWidth + 40, 0);
        };

        var deptTween = gsap.to(track, {
          x: function () { return -getScrollDist(); },
          ease: 'none',
          scrollTrigger: {
            trigger: deptSec,
            pin: true,
            scrub: 0.7,
            start: 'top top',
            end: function () { return '+=' + (getScrollDist() + 260); },
            invalidateOnRefresh: true,
            onUpdate: function (self) {
              var p = self.progress;
              if (progFill) progFill.style.transform = 'scaleX(' + Math.max(0.25, p).toFixed(3) + ')';
              if (counter) {
                var idx = Math.min(4, Math.floor(p * 3.99) + 1);
                counter.textContent = '0' + idx + ' / 04';
              }
            }
          }
        });

        // Clean up pinned class on matchMedia revert
        return function () {
          deptSec.classList.remove('is-pinned');
          if (deptTween && deptTween.scrollTrigger) deptTween.scrollTrigger.kill();
          gsap.set(track, { clearProps: 'x' });
        };
      }
    });

    // Print Studio pinned moment on desktop
    mm.add('(min-width: 1024px)', function () {
      var studioSec = document.getElementById('printing');
      if (!studioSec) return;
      studioSec.classList.add('is-pinned');
      var st = ScrollTrigger.create({
        trigger: studioSec,
        pin: true,
        start: 'top top',
        end: '+=360',
        scrub: 0.4,
        onUpdate: function (self) {
          // Gentle subtle studio stage float while pinned
          var wrap = studioSec.querySelector('.studio-morph-wrap');
          if (wrap) {
            gsap.set(wrap, { rotation: (self.progress - 0.5) * 6, y: (self.progress - 0.5) * -10 });
          }
        }
      });
      return function () {
        studioSec.classList.remove('is-pinned');
        st.kill();
      };
    });

    // Sports Section: Cricket Ball & Shuttlecock Scroll Motion Paths
    var ball = document.getElementById('moving-cricket-ball');
    var cricketPath = document.getElementById('cricket-path');
    var shuttle = document.getElementById('moving-shuttlecock');
    var shuttleArc = document.getElementById('shuttle-arc');

    if (ball && cricketPath && global.MotionPathPlugin) {
      gsap.to(ball, {
        motionPath: {
          path: cricketPath,
          align: cricketPath,
          alignOrigin: [0.5, 0.5],
          autoRotate: false
        },
        rotation: 720,
        transformOrigin: 'center center',
        ease: 'none',
        scrollTrigger: {
          trigger: '#sports',
          start: 'top 90%',
          end: 'bottom 15%',
          scrub: 0.9
        }
      });
    }

    if (shuttle && shuttleArc && global.MotionPathPlugin) {
      gsap.to(shuttle, {
        motionPath: {
          path: shuttleArc,
          align: shuttleArc,
          alignOrigin: [0.5, 0.5],
          autoRotate: true
        },
        ease: 'none',
        scrollTrigger: {
          trigger: '#sports',
          start: 'top 95%',
          end: 'bottom 10%',
          scrub: 1.0
        }
      });
    }

    // Sports Cards Staggered Entrance
    gsap.from('.product-card', {
      y: 42,
      opacity: 0,
      scale: 0.96,
      duration: 0.6,
      stagger: 0.12,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: '.sports__grid',
        start: 'top 82%',
        once: true
      }
    });

    // Toys & Essentials: Clip-Path Image Reveals
    document.querySelectorAll('.clip-reveal').forEach(function (box) {
      var img = box.querySelector('img');
      gsap.fromTo(
        box,
        { clipPath: 'inset(0% 100% 0% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.85,
          ease: 'power4.inOut',
          scrollTrigger: {
            trigger: box,
            start: 'top 82%',
            once: true
          }
        }
      );
      if (img) {
        gsap.fromTo(
          img,
          { scale: 1.18 },
          {
            scale: 1,
            duration: 0.95,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: box,
              start: 'top 82%',
              once: true
            }
          }
        );
      }
    });

    // Parallax stickers & cards inside spotlight
    document.querySelectorAll('[data-parallax]').forEach(function (el) {
      var shift = parseFloat(el.getAttribute('data-parallax')) || 20;
      gsap.fromTo(
        el,
        { y: -shift },
        {
          y: shift,
          ease: 'none',
          scrollTrigger: {
            trigger: el.closest('.spotlight-card') || el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6
          }
        }
      );
    });

    // Stacking mini-items inside Toys & Essentials
    gsap.from('.stack-item', {
      y: 26,
      opacity: 0,
      rotation: -1.5,
      duration: 0.45,
      stagger: 0.08,
      ease: 'back.out(1.4)',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: '.spotlight',
        start: 'top 72%',
        once: true
      }
    });

    // About Us & Physical Shop Gallery reveals
    gsap.from('.owner-card, .about-story', {
      y: 34,
      opacity: 0,
      duration: 0.65,
      stagger: 0.14,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: '#about',
        start: 'top 78%',
        once: true
      }
    });

    gsap.from('.gallery-card', {
      y: 26,
      opacity: 0,
      scale: 0.96,
      duration: 0.45,
      stagger: { amount: 0.55, from: 'start' },
      ease: 'power2.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: '#shop-gallery-grid',
        start: 'top 84%',
        once: true
      }
    });

    // Footer oversized kinetic wordmark reveal
    var wordmark = document.getElementById('footer-wordmark');
    if (wordmark) {
      var fChars = splitTextChars(wordmark, 'footer-wordmark__word', 'footer-wordmark__char');
      gsap.from(fChars, {
        yPercent: 95,
        opacity: 0,
        rotation: function (i) { return (i % 2 === 0 ? -12 : 12); },
        duration: 0.65,
        stagger: 0.04,
        ease: 'back.out(1.7)',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: '.site-footer',
          start: 'top 88%',
          once: true
        }
      });
    }

    // Hero Layered Background Motion Graphics (ScrollTrigger scrub, transform + opacity only)
    var heroEl = document.querySelector('.hero');
    var heroLayers = gsap.utils.toArray('.hero__motion-layer');
    if (heroEl && heroLayers.length > 0 && !prefersReduced()) {
      var mmHero = gsap.matchMedia();

      mmHero.add('(min-width: 768px)', function () {
        heroLayers.forEach(function (layer, idx) {
          var depth = parseFloat(layer.getAttribute('data-depth') || '0.4');
          gsap.fromTo(
            layer,
            { y: 0, x: 0, rotation: 0 },
            {
              y: Math.round(-110 * depth),
              x: idx % 2 === 0 ? Math.round(24 * depth) : Math.round(-20 * depth),
              rotation: idx % 2 === 0 ? 6 : -6,
              opacity: 0.06,
              ease: 'none',
              scrollTrigger: {
                trigger: heroEl,
                start: 'top top',
                end: 'bottom top',
                scrub: 1.1
              }
            }
          );
        });
      });

      mmHero.add('(max-width: 767px)', function () {
        heroLayers.forEach(function (layer) {
          var depth = parseFloat(layer.getAttribute('data-depth') || '0.4');
          gsap.fromTo(
            layer,
            { y: 0 },
            {
              y: Math.round(-42 * depth),
              opacity: 0.04,
              ease: 'none',
              scrollTrigger: {
                trigger: heroEl,
                start: 'top top',
                end: 'bottom top',
                scrub: 1.0
              }
            }
          );
        });
      });
    }

    // Refresh after fonts & images load so pin heights are exact
    global.addEventListener('load', function () {
      ScrollTrigger.refresh();
    });
  }

  function init() {
    initLenis();
    initHeader();
    initMicroInteractions();
    initScrollAnimations();
    runPreloader(function () {
      initHeroEntrance();
    });
  }

  global.SUMIT_ANIM = { init: init };
})(window);
