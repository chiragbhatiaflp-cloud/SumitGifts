/* ==========================================================================
   Sumit Gifts — About Us Physical Shop Gallery (15 Photos) & Lightbox
   ========================================================================== */

(function (global) {
  'use strict';

  var GALLERY_ITEMS = [
    {
      num: '01',
      src: 'assets/shop/01-toys-wall-shelf.jpg',
      alt: 'Wall shelf inside Sumit Gift Centre stocked with board games, RC cars, flasks, mugs, and gift boxes',
      title: 'Main Toy & Gift Wall Shelf',
      category: 'shelves',
      categoryLabel: 'Shelves & Frames',
      trimLeft: true
    },
    {
      num: '02',
      src: 'assets/shop/02-glass-gift-cabinet.jpg',
      alt: 'Glass display cabinet featuring Buddha showpieces, greeting cards, mugs, couple figurines, and photo frames',
      title: 'Glass Display Gift Cabinet',
      category: 'shelves',
      categoryLabel: 'Shelves & Frames'
    },
    {
      num: '03',
      src: 'assets/shop/03-shop-exterior.jpg',
      alt: 'Exterior storefront of Sumit Gift Centre in Nagri Palampur showing signage, cricket bats, balls, and printing services',
      title: 'Sumit Gift Centre — Nagri Palampur',
      category: 'shopfront',
      categoryLabel: 'Shopfront'
    },
    {
      num: '04',
      src: 'assets/shop/04-printed-mugs-display.jpg',
      alt: 'Shelf of King and Queen printed mugs, smiley alarm clock, couple showpieces, and wooden pen stands',
      title: 'Printed Mugs & Desk Keepsakes',
      category: 'toys',
      categoryLabel: 'Toys & Mugs'
    },
    {
      num: '05',
      src: 'assets/shop/05-buddha-palm-idol.jpg',
      alt: 'Close-up of matte black and gold Buddha palm idol showpiece',
      title: 'Black & Gold Buddha Palm Idol',
      category: 'gifts',
      categoryLabel: 'Gifts & Idols'
    },
    {
      num: '06',
      src: 'assets/shop/06-wall-art-and-idols.jpg',
      alt: 'Framed Buddha and scenic landscape wall art displayed above Shiva and Sai Baba idols',
      title: 'Wall Art Frames & Idols',
      category: 'gifts',
      categoryLabel: 'Gifts & Idols'
    },
    {
      num: '07',
      src: 'assets/shop/07-teddy-rose-heart-box.jpg',
      alt: 'Heart-shaped gift box holding a white plush teddy bear and red roses with I Love You tag',
      title: 'Teddy & Rose Heart Gift Box',
      category: 'gifts',
      categoryLabel: 'Gifts & Idols'
    },
    {
      num: '08',
      src: 'assets/shop/08-boxed-rose-teddies.jpg',
      alt: 'Display of boxed miniature teddy bears and red rose keepsake gifts',
      title: 'Boxed Rose & Teddy Keepsakes',
      category: 'gifts',
      categoryLabel: 'Gifts & Idols'
    },
    {
      num: '09',
      src: 'assets/shop/09-inside-shop-corner.jpg',
      alt: 'Corner view inside the shop showing pink teddy bear, shelves, action figures, cricket bats, and badminton rackets',
      title: 'Inside Corner & Sports Rack',
      category: 'shelves',
      categoryLabel: 'Shelves & Frames'
    },
    {
      num: '10',
      src: 'assets/shop/10-family-photo-frames.jpg',
      alt: 'Multi-photo Family collage frame and wooden heart tree photo frame on top shelf',
      title: 'Family & Heart Collage Frames',
      category: 'shelves',
      categoryLabel: 'Shelves & Frames'
    },
    {
      num: '11',
      src: 'assets/shop/11-ganesha-art-snowglobes.jpg',
      alt: 'Framed Ganesha and sunset boat paintings above musical snow globes and glass shelf gifts',
      title: 'Ganesha Art & Snow Globes',
      category: 'gifts',
      categoryLabel: 'Gifts & Idols'
    },
    {
      num: '12',
      src: 'assets/shop/12-couple-mugs-bobbleheads.jpg',
      alt: 'Gold-lid ceramic couple mugs alongside cheerful yellow smiley bobbleheads',
      title: 'Gold-Lid Couple Mugs & Smileys',
      category: 'toys',
      categoryLabel: 'Toys & Mugs'
    },
    {
      num: '13',
      src: 'assets/shop/13-steel-almirah.jpg',
      alt: 'Purple and teal real steel mini almirah piggy bank lockers with mirrors, handles, and lock keys',
      title: 'Real Steel Mini Almirah Lockers',
      category: 'toys',
      categoryLabel: 'Toys & Mugs'
    },
    {
      num: '14',
      src: 'assets/shop/14-festive-shop-front.jpg',
      alt: 'Sumit Gift Centre storefront decorated with bright marigold torans, garlands, and festive displays',
      title: 'Festive Season Shopfront',
      category: 'shopfront',
      categoryLabel: 'Shopfront'
    },
    {
      num: '15',
      src: 'assets/shop/15-offroad-toy-cars.jpg',
      alt: 'Off-road 4x4 toy truck, battery-operated tanks, and boxed RC cars on shelf',
      title: 'Off-Road 4×4 & RC Toy Shelf',
      category: 'toys',
      categoryLabel: 'Toys & Mugs',
      trimLeft: true
    }
  ];

  var visibleItems = GALLERY_ITEMS.slice();
  var activeIndex = 0;
  var activeFilter = 'all';

  var els = {};

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderGrid() {
    if (!els.grid) return;
    visibleItems = activeFilter === 'all'
      ? GALLERY_ITEMS.slice()
      : GALLERY_ITEMS.filter(function (item) { return item.category === activeFilter; });

    els.grid.innerHTML = visibleItems.map(function (item, idx) {
      var imgCls = item.trimLeft ? 'gallery-card__img gallery-card__img--trim-left' : 'gallery-card__img';
      return (
        '<button type="button" class="gallery-card" data-gallery-idx="' + idx + '" data-cursor-label="ZOOM" aria-label="View photo ' + item.num + ': ' + escapeHtml(item.title) + '">' +
          '<div class="gallery-card__media">' +
            '<img src="' + item.src + '" alt="' + escapeHtml(item.alt) + '" class="' + imgCls + '" loading="lazy">' +
            '<span class="gallery-card__num">' + item.num + '</span>' +
            '<span class="gallery-card__zoom" aria-hidden="true"><span class="material-symbols-outlined">zoom_in</span></span>' +
          '</div>' +
          '<div class="gallery-card__meta">' +
            '<span class="gallery-card__title">' + escapeHtml(item.title) + '</span>' +
            '<span class="gallery-card__cat">' + escapeHtml(item.categoryLabel) + '</span>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    if (els.countLabel) {
      els.countLabel.textContent = 'Showing ' + visibleItems.length + ' of ' + GALLERY_ITEMS.length + ' photos';
    }
  }

  function updateLightbox() {
    var item = visibleItems[activeIndex];
    if (!item || !els.lbImg) return;
    els.lbImg.src = item.src;
    els.lbImg.alt = item.alt;
    if (els.lbTitle) els.lbTitle.textContent = item.title;
    if (els.lbCat) els.lbCat.textContent = item.categoryLabel;
    if (els.lbCounter) els.lbCounter.textContent = item.num + ' · ' + (activeIndex + 1) + ' / ' + visibleItems.length;
  }

  function openLightbox(idx) {
    if (!els.lightbox || !visibleItems[idx]) return;
    activeIndex = idx;
    updateLightbox();
    els.lightbox.classList.add('is-open');
    els.lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    if (global.__lenis) global.__lenis.stop();
    if (els.lbClose) els.lbClose.focus();
  }

  function closeLightbox() {
    if (!els.lightbox) return;
    els.lightbox.classList.remove('is-open');
    els.lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (global.__lenis) global.__lenis.start();
  }

  function stepLightbox(delta) {
    if (!visibleItems.length) return;
    activeIndex = (activeIndex + delta + visibleItems.length) % visibleItems.length;
    updateLightbox();
  }

  function init() {
    els.grid = document.getElementById('shop-gallery-grid');
    els.countLabel = document.getElementById('gallery-showing-count');
    els.lightbox = document.getElementById('shop-lightbox');
    els.lbImg = document.getElementById('lightbox-img');
    els.lbTitle = document.getElementById('lightbox-title');
    els.lbCat = document.getElementById('lightbox-cat');
    els.lbCounter = document.getElementById('lightbox-counter');
    els.lbClose = document.getElementById('lightbox-close');
    els.lbPrev = document.getElementById('lightbox-prev');
    els.lbNext = document.getElementById('lightbox-next');

    if (!els.grid) return;

    renderGrid();

    // Filter pill click
    document.querySelectorAll('.gallery-filter').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeFilter = btn.getAttribute('data-filter') || 'all';
        document.querySelectorAll('.gallery-filter').forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderGrid();
        if (global.ScrollTrigger) global.ScrollTrigger.refresh();
      });
    });

    // Open lightbox from grid
    els.grid.addEventListener('click', function (e) {
      var card = e.target.closest('[data-gallery-idx]');
      if (!card) return;
      openLightbox(parseInt(card.getAttribute('data-gallery-idx'), 10) || 0);
    });

    // Also allow clicking the homepage almirah photo to open it in the lightbox
    document.querySelectorAll('[data-open-almirah]').forEach(function (el) {
      el.addEventListener('click', function () {
        activeFilter = 'all';
        document.querySelectorAll('.gallery-filter').forEach(function (b) {
          b.setAttribute('aria-pressed', b.getAttribute('data-filter') === 'all' ? 'true' : 'false');
        });
        renderGrid();
        var almirahIdx = visibleItems.findIndex(function (i) { return i.num === '13'; });
        openLightbox(almirahIdx >= 0 ? almirahIdx : 0);
      });
    });

    if (els.lbClose) els.lbClose.addEventListener('click', closeLightbox);
    if (els.lbPrev) els.lbPrev.addEventListener('click', function () { stepLightbox(-1); });
    if (els.lbNext) els.lbNext.addEventListener('click', function () { stepLightbox(1); });

    if (els.lightbox) {
      els.lightbox.addEventListener('click', function (e) {
        if (e.target === els.lightbox) closeLightbox();
      });
    }

    document.addEventListener('keydown', function (e) {
      if (!els.lightbox || !els.lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') stepLightbox(-1);
      else if (e.key === 'ArrowRight') stepLightbox(1);
    });
  }

  global.SUMIT_GALLERY = { init: init };
})(window);
