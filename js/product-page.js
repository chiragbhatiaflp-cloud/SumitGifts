/* ==========================================================================
   Sumit Gifts — Product Detail Page (Gallery, Zoom, Custom Print, Reviews)
   ========================================================================== */

(function (global) {
  'use strict';

  var SB = global.SUMIT_SUPABASE;
  var DATA = global.SUMIT_DATA;
  var CART_KEY = 'sumit_gifts_cart_v1';

  var state = {
    product: null,
    section: null,
    photos: [],
    activePhotoIdx: 0,
    qty: 1,
    designUrl: '',
    reviews: [],
    myReview: null,
    canReview: false,
    user: null
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatINR(val) {
    return DATA ? DATA.formatINR(val) : '₹' + Number(val || 0).toLocaleString('en-IN');
  }

  function effectivePrice(p) {
    var price = Number(p.price || 0);
    var disc = Number(p.discount_percent || 0);
    return (disc > 0 && disc < 100) ? Math.round(price * (100 - disc) / 100) : price;
  }

  function resolveAsset(url) {
    if (!url) return '../assets/art/toys-box.jpg';
    if (url.indexOf('http') === 0 || url.indexOf('data:') === 0 || url.indexOf('/') === 0 || url.indexOf('../') === 0) return url;
    return '../' + url;
  }

  function getProductId() {
    var params = new URLSearchParams(global.location.search);
    var id = (params.get('id') || '').trim();
    if (id) return id;
    var parts = (global.location.pathname || '').replace(/\/+$/, '').split('/').filter(Boolean);
    var idx = parts.indexOf('product');
    if (idx !== -1 && parts[idx + 1] && parts[idx + 1] !== 'index.html') return parts[idx + 1];
    return '';
  }

  function showToast(msg) {
    var t = document.getElementById('toast');
    var tm = document.getElementById('toast-msg');
    if (!t || !tm) return;
    tm.textContent = msg;
    t.classList.add('is-open');
    setTimeout(function () { t.classList.remove('is-open'); }, 2600);
  }

  function updateCartBadge() {
    try {
      var raw = global.localStorage.getItem(CART_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      var count = Array.isArray(arr) ? arr.reduce(function (s, i) { return s + (i.qty || 0); }, 0) : 0;
      var el = document.getElementById('cart-count');
      if (el) el.textContent = String(count);
    } catch (e) {}
  }

  function addCurrentToCart() {
    var p = state.product;
    if (!p || Number(p.stock) <= 0) return false;

    var noteEl = document.getElementById('pdp-custom-notes');
    var customNote = noteEl ? noteEl.value.trim() : '';
    var designUrl = state.designUrl || '';
    var key = p.id + (customNote ? '::' + customNote : '') + (designUrl ? '::design' : '');

    var cart = [];
    try {
      var raw = global.localStorage.getItem(CART_KEY);
      if (raw) cart = JSON.parse(raw) || [];
    } catch (e) { cart = []; }

    var existing = cart.find(function (i) { return i.key === key; });
    if (existing) {
      existing.qty = Math.min(Number(p.stock), existing.qty + state.qty);
    } else {
      cart.push({
        key: key,
        id: p.id,
        qty: state.qty,
        customNote: customNote,
        designUrl: designUrl
      });
    }
    global.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartBadge();
    return true;
  }

  function renderGallery() {
    var mainImg = document.getElementById('pdp-main-img');
    var thumbsEl = document.getElementById('pdp-thumbs');
    var zoomImg = document.getElementById('pdp-zoom-img');

    var activeUrl = state.photos[state.activePhotoIdx] || '../assets/art/toys-box.jpg';
    mainImg.src = activeUrl;
    mainImg.alt = state.product ? state.product.name : 'Product';
    if (zoomImg) zoomImg.src = activeUrl;

    thumbsEl.innerHTML = state.photos.map(function (url, idx) {
      return (
        '<button type="button" class="pdp-thumb-btn ' + (idx === state.activePhotoIdx ? 'is-active' : '') + '" data-thumb-idx="' + idx + '" aria-label="View photo ' + (idx + 1) + '">' +
          '<img src="' + escapeHtml(url) + '" alt="Thumbnail ' + (idx + 1) + '">' +
        '</button>'
      );
    }).join('');
  }

  function renderReviews() {
    var listEl = document.getElementById('reviews-list');
    var avgEl = document.getElementById('rev-avg');
    var totalEl = document.getElementById('rev-total');
    var barsEl = document.getElementById('rev-bars');
    var pillEl = document.getElementById('pdp-rating-pill');

    var visible = state.reviews.filter(function (r) { return !r.is_hidden; });
    var count = visible.length;
    var avg = count > 0
      ? (visible.reduce(function (s, r) { return s + Number(r.rating || 0); }, 0) / count).toFixed(1)
      : '0.0';

    avgEl.textContent = avg + ' ★';
    totalEl.textContent = count + (count === 1 ? ' verified review' : ' verified reviews');
    pillEl.innerHTML = count > 0
      ? '<span class="badge badge--accent">' + avg + ' ★</span><span>(' + count + ' ' + (count === 1 ? 'review' : 'reviews') + ')</span>'
      : '<span class="badge badge--surface">No reviews yet</span>';

    barsEl.innerHTML = [5, 4, 3, 2, 1].map(function (star) {
      var c = visible.filter(function (r) { return Number(r.rating) === star; }).length;
      var pct = count > 0 ? Math.round((c / count) * 100) : 0;
      return (
        '<div class="star-bar-row">' +
          '<span>' + star + ' ★</span>' +
          '<div class="star-bar-track"><div class="star-bar-fill" style="width:' + pct + '%;"></div></div>' +
          '<span class="tabular-nums">' + c + '</span>' +
        '</div>'
      );
    }).join('');

    if (count === 0) {
      listEl.innerHTML = '<p style="margin:0;font-weight:700;color:var(--color-on-surface-variant);">No reviews yet</p>';
      return;
    }

    listEl.innerHTML = visible.map(function (r) {
      var photosHtml = (Array.isArray(r.photos) && r.photos.length > 0)
        ? '<div class="review-photos-row">' + r.photos.map(function (u) {
            return '<img src="' + escapeHtml(u) + '" class="review-photo-thumb" data-zoom-src="' + escapeHtml(u) + '" alt="Customer review photo">';
          }).join('') + '</div>'
        : '';
      return (
        '<article class="review-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
            '<div><strong>' + escapeHtml(r.reviewer_name || 'Verified Buyer') + '</strong> · <span class="badge badge--accent">' + r.rating + ' ★</span></div>' +
            '<small style="color:var(--color-on-surface-variant);">' + new Date(r.created_at).toLocaleDateString('en-IN') + '</small>' +
          '</div>' +
          '<p style="margin:0;line-height:1.5;">' + escapeHtml(r.comment) + '</p>' +
          photosHtml +
        '</article>'
      );
    }).join('');
  }

  async function initProductPage() {
    updateCartBadge();
    var pid = getProductId();
    var loadingEl = document.getElementById('pdp-loading');
    var contentEl = document.getElementById('pdp-content');

    var backBtn = document.getElementById('pdp-back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', function (e) {
        if (global.history.length > 1 && document.referrer && document.referrer.indexOf(global.location.host) !== -1) {
          e.preventDefault();
          global.history.back();
        }
      });
    }

    if (!pid || !SB || !SB.isConfigured || !SB.client) {
      loadingEl.innerHTML = '<p style="margin:0;font-weight:800;">Product not found.</p>';
      return;
    }

    try {
      var [pRes, secRes, setRes, revRes, user] = await Promise.all([
        SB.client.from('products').select('*').eq('id', pid).eq('is_visible', true).single(),
        SB.client.from('sections').select('*').order('sort_order', { ascending: true }),
        SB.client.from('shop_settings').select('*').eq('id', 1).single(),
        SB.client.from('product_reviews').select('*').eq('product_id', pid).order('created_at', { ascending: false }),
        SB.getUser()
      ]);

      if (setRes.data) {
        global.SUMIT_SHOP_SETTINGS = setRes.data;
        if (setRes.data.accent_color) document.documentElement.style.setProperty('--color-accent', setRes.data.accent_color);
        if (setRes.data.primary_color) document.documentElement.style.setProperty('--color-primary', setRes.data.primary_color);
      }

      if (pRes.error || !pRes.data) {
        loadingEl.innerHTML = '<p style="margin:0;font-weight:800;">Product not found or hidden.</p><a href="../index.html" class="chunky-btn chunky-btn--primary" style="margin-top:12px;">Back to Shop</a>';
        return;
      }

      var p = pRes.data;
      state.product = p;
      state.user = user;
      state.reviews = revRes.data || [];

      var sections = secRes.data || [];
      var secSlug = (p.section_id || String(p.category || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'));
      var secObj = sections.find(function (s) { return s.id === secSlug || s.slug === secSlug; });
      state.section = secObj;
      var secName = secObj ? secObj.name : (p.category || 'Shop');
      var secHref = ['toys', 'essentials', 'sports', 'custom-printing'].indexOf(secSlug) !== -1
        ? '../category/' + secSlug + '/'
        : '../category/?section=' + encodeURIComponent(secSlug);

      document.title = p.name + ' — Sumit Gifts';
      document.getElementById('pdp-bc-section').textContent = secName;
      document.getElementById('pdp-bc-section').href = secHref;
      document.getElementById('pdp-bc-name').textContent = p.name;

      var secBadge = document.getElementById('pdp-section-badge');
      secBadge.textContent = secName.toUpperCase();
      secBadge.href = secHref;

      state.photos = (Array.isArray(p.photos) && p.photos.length > 0)
        ? p.photos.map(resolveAsset)
        : ['../assets/art/toys-box.jpg'];
      renderGallery();

      document.getElementById('pdp-title').textContent = p.name;
      document.getElementById('pdp-desc').textContent = p.description || '';

      var eff = effectivePrice(p);
      var hasDisc = Number(p.discount_percent) > 0;
      document.getElementById('pdp-price').textContent = formatINR(eff);
      if (hasDisc) {
        var mrpEl = document.getElementById('pdp-mrp');
        var dBadge = document.getElementById('pdp-discount-badge');
        mrpEl.textContent = formatINR(p.price);
        mrpEl.hidden = false;
        dBadge.textContent = '-' + p.discount_percent + '% OFF';
        dBadge.hidden = false;
      }

      var stock = Number(p.stock || 0);
      var outOfStock = stock <= 0;
      var stockBadge = document.getElementById('pdp-stock-badge');
      var stockNote = document.getElementById('pdp-stock-note');
      stockBadge.textContent = outOfStock ? 'OUT OF STOCK' : 'IN STOCK';
      stockBadge.className = 'badge ' + (outOfStock ? 'badge--terracotta' : 'badge--green-solid');
      stockNote.textContent = outOfStock ? 'Currently unavailable' : (stock + ' available');

      var addBtn = document.getElementById('pdp-add-btn');
      var buyBtn = document.getElementById('pdp-buy-btn');
      var decBtn = document.getElementById('pdp-qty-dec');
      var incBtn = document.getElementById('pdp-qty-inc');
      if (outOfStock) {
        addBtn.disabled = true;
        buyBtn.disabled = true;
        decBtn.disabled = true;
        incBtn.disabled = true;
      }

      // Custom Printing box
      var isCustomPrint = secSlug === 'custom-printing' || String(p.category || '').toLowerCase().indexOf('print') !== -1;
      if (isCustomPrint) {
        document.getElementById('pdp-custom-box').hidden = false;
      }

      // Specifications
      var specs = Array.isArray(p.specs) ? p.specs : [];
      if (specs.length > 0) {
        document.getElementById('pdp-specs-wrap').hidden = false;
        document.getElementById('pdp-specs-body').innerHTML = specs.map(function (sp) {
          return '<tr><th>' + escapeHtml(sp.label) + '</th><td>' + escapeHtml(sp.value) + '</td></tr>';
        }).join('');
      }

      // Review eligibility (logged in + Delivered order containing this product)
      var eligNote = document.getElementById('reviews-eligibility-note');
      if (user) {
        var delivRes = await SB.client
          .from('orders')
          .select('id, order_items!inner(product_id)')
          .eq('user_id', user.id)
          .eq('status', 'Delivered')
          .eq('order_items.product_id', pid)
          .limit(1);

        state.myReview = state.reviews.find(function (r) { return r.user_id === user.id; }) || null;
        if (delivRes.data && delivRes.data.length > 0) {
          state.canReview = true;
          document.getElementById('review-form-wrap').hidden = false;
          if (state.myReview) {
            document.getElementById('review-form-title').textContent = 'Edit Your Review';
            document.getElementById('rev-rating').value = String(state.myReview.rating);
            document.getElementById('rev-comment').value = state.myReview.comment || '';
            document.getElementById('rev-submit-btn').textContent = 'Update Review';
          }
          eligNote.textContent = 'Verified buyer';
        } else {
          eligNote.textContent = 'Only customers who received this item can review';
        }
      } else {
        eligNote.textContent = 'Log in after delivery to write a review';
      }

      renderReviews();

      // Related Products from the same section
      var relRes = await SB.client
        .from('products')
        .select('*')
        .eq('is_visible', true)
        .eq('section_id', secSlug)
        .neq('id', pid)
        .limit(4);

      if (relRes.data && relRes.data.length > 0) {
        document.getElementById('related-section').hidden = false;
        document.getElementById('related-grid').innerHTML = relRes.data.map(function (rp) {
          var rImg = resolveAsset(Array.isArray(rp.photos) && rp.photos[0]);
          return (
            '<article class="chunky-frame product-card">' +
              '<a href="../product/?id=' + encodeURIComponent(rp.id) + '" class="product-card__art" style="display:block;">' +
                '<img src="' + escapeHtml(rImg) + '" alt="' + escapeHtml(rp.name) + '" width="400" height="200" loading="lazy" style="object-fit:cover;">' +
              '</a>' +
              '<div style="display:flex;flex-direction:column;gap:8px;">' +
                '<div class="product-card__top">' +
                  '<span class="badge badge--green">' + escapeHtml(secName.toUpperCase()) + '</span>' +
                  '<span class="product-card__price tabular-nums">' + formatINR(effectivePrice(rp)) + '</span>' +
                '</div>' +
                '<h3 class="product-card__title"><a href="../product/?id=' + encodeURIComponent(rp.id) + '">' + escapeHtml(rp.name) + '</a></h3>' +
              '</div>' +
              '<footer class="product-card__foot">' +
                '<span class="stock-label">' + (Number(rp.stock) > 0 ? 'IN STOCK' : 'OUT OF STOCK') + '</span>' +
                '<a href="../product/?id=' + encodeURIComponent(rp.id) + '" class="chunky-btn chunky-btn--sm chunky-btn--ink">View</a>' +
              '</footer>' +
            '</article>'
          );
        }).join('');
      }

      loadingEl.hidden = true;
      contentEl.hidden = false;
    } catch (err) {
      loadingEl.innerHTML = '<p style="margin:0;color:var(--color-terracotta);font-weight:800;">Error loading product: ' + escapeHtml(err.message) + '</p>';
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initProductPage();

    // Thumbnails click
    document.getElementById('pdp-thumbs').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-thumb-idx]');
      if (!btn) return;
      state.activePhotoIdx = Number(btn.getAttribute('data-thumb-idx'));
      renderGallery();
    });

    // Touch swipe on mobile main photo
    var mainFrame = document.getElementById('pdp-main-frame');
    var touchStartX = 0;
    mainFrame.addEventListener('touchstart', function (e) {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    mainFrame.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].screenX - touchStartX;
      if (Math.abs(dx) > 40 && state.photos.length > 1) {
        if (dx < 0) state.activePhotoIdx = (state.activePhotoIdx + 1) % state.photos.length;
        else state.activePhotoIdx = (state.activePhotoIdx - 1 + state.photos.length) % state.photos.length;
        renderGallery();
      }
    }, { passive: true });

    // Zoom modal
    var zoomModal = document.getElementById('pdp-zoom-modal');
    var zoomImg = document.getElementById('pdp-zoom-img');
    mainFrame.addEventListener('click', function () {
      zoomImg.src = state.photos[state.activePhotoIdx] || '../assets/art/toys-box.jpg';
      zoomModal.classList.add('is-open');
      zoomModal.setAttribute('aria-hidden', 'false');
    });
    document.getElementById('reviews-list').addEventListener('click', function (e) {
      var src = e.target.getAttribute('data-zoom-src');
      if (!src) return;
      zoomImg.src = src;
      zoomModal.classList.add('is-open');
      zoomModal.setAttribute('aria-hidden', 'false');
    });
    document.getElementById('pdp-zoom-close').addEventListener('click', function () {
      zoomModal.classList.remove('is-open');
      zoomModal.setAttribute('aria-hidden', 'true');
    });
    zoomModal.addEventListener('click', function (e) {
      if (e.target === zoomModal) {
        zoomModal.classList.remove('is-open');
        zoomModal.setAttribute('aria-hidden', 'true');
      }
    });

    // Quantity stepper
    document.getElementById('pdp-qty-dec').addEventListener('click', function () {
      if (state.qty > 1) {
        state.qty -= 1;
        document.getElementById('pdp-qty-val').textContent = String(state.qty);
      }
    });
    document.getElementById('pdp-qty-inc').addEventListener('click', function () {
      var max = state.product ? Number(state.product.stock || 1) : 1;
      if (state.qty < max) {
        state.qty += 1;
        document.getElementById('pdp-qty-val').textContent = String(state.qty);
      }
    });

    // Custom print design upload
    document.getElementById('pdp-design-file').addEventListener('change', async function (e) {
      var file = e.target.files && e.target.files[0];
      var statusEl = document.getElementById('pdp-design-status');
      if (!file) return;
      if (!state.user) {
        statusEl.textContent = 'Please log in first to upload a custom print design.';
        statusEl.style.color = 'var(--color-terracotta)';
        return;
      }
      statusEl.textContent = 'Uploading design...';
      statusEl.style.color = 'var(--color-primary)';
      try {
        var ext = (file.name.split('.').pop() || 'png').toLowerCase();
        var path = state.user.id + '/' + Date.now() + '.' + ext;
        var up = await SB.client.storage.from('print-designs').upload(path, file, { upsert: true });
        if (up.error) throw up.error;
        var pub = SB.client.storage.from('print-designs').getPublicUrl(path);
        state.designUrl = pub.data.publicUrl;
        statusEl.textContent = 'Design uploaded!';
        statusEl.style.color = 'var(--color-tertiary)';
      } catch (err) {
        statusEl.textContent = 'Upload failed: ' + err.message;
        statusEl.style.color = 'var(--color-terracotta)';
      }
    });

    // Add to Bag & Buy Now
    document.getElementById('pdp-add-btn').addEventListener('click', function () {
      if (addCurrentToCart()) showToast('Added to bag!');
    });
    document.getElementById('pdp-buy-btn').addEventListener('click', function () {
      if (addCurrentToCart()) global.location.href = '../bag/';
    });

    // Submit / Edit Review
    document.getElementById('review-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var alertEl = document.getElementById('review-alert');
      var btn = document.getElementById('rev-submit-btn');
      var rating = Number(document.getElementById('rev-rating').value);
      var comment = document.getElementById('rev-comment').value.trim();
      var files = document.getElementById('rev-photos').files;

      btn.disabled = true;
      try {
        var photos = state.myReview && Array.isArray(state.myReview.photos) ? state.myReview.photos.slice() : [];
        if (files && files.length > 0) {
          for (var i = 0; i < files.length; i++) {
            var ext = (files[i].name.split('.').pop() || 'jpg').toLowerCase();
            var path = state.user.id + '/' + Date.now() + '-' + i + '.' + ext;
            var up = await SB.client.storage.from('review-photos').upload(path, files[i], { upsert: true });
            if (up.error) throw up.error;
            photos.push(SB.client.storage.from('review-photos').getPublicUrl(path).data.publicUrl);
          }
        }

        var profile = await SB.getProfile();
        var reviewerName = (profile && profile.full_name) ? profile.full_name : state.user.email.split('@')[0];

        var payload = {
          product_id: state.product.id,
          user_id: state.user.id,
          reviewer_name: reviewerName,
          rating: rating,
          comment: comment,
          photos: photos
        };

        var res = state.myReview
          ? await SB.client.from('product_reviews').update(payload).eq('id', state.myReview.id)
          : await SB.client.from('product_reviews').insert(payload);

        if (res.error) throw res.error;
        alertEl.className = 'auth-alert is-visible auth-alert--success';
        alertEl.textContent = 'Review saved!';
        var revRes = await SB.client.from('product_reviews').select('*').eq('product_id', state.product.id).order('created_at', { ascending: false });
        state.reviews = revRes.data || [];
        state.myReview = state.reviews.find(function (r) { return r.user_id === state.user.id; }) || null;
        renderReviews();
      } catch (err) {
        alertEl.className = 'auth-alert is-visible auth-alert--error';
        alertEl.textContent = err.message || 'Could not save review.';
      } finally {
        btn.disabled = false;
      }
    });
  });
})(window);
