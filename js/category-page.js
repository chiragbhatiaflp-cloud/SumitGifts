/* ==========================================================================
   Sumit Gifts — Category Page (Loads Section Info & Visible Products from Supabase)
   ========================================================================== */

(function (global) {
  'use strict';

  var SB = global.SUMIT_SUPABASE;
  var DATA = global.SUMIT_DATA;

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
    if (disc > 0 && disc < 100) {
      return Math.round(price * (100 - disc) / 100);
    }
    return price;
  }

  function getRootPrefix() {
    var path = (global.location.pathname || '').replace(/\/+$/, '');
    var parts = path.split('/').filter(Boolean);
    // e.g. /category/toys -> depth 2 -> ../../
    // e.g. /category or /category/index.html -> depth 1 -> ../
    var idx = parts.indexOf('category');
    if (idx === -1) return '../';
    var after = parts.slice(idx + 1).filter(function (p) { return p !== 'index.html'; });
    return after.length >= 1 ? '../../' : '../';
  }

  function getRequestedSlug() {
    var params = new URLSearchParams(global.location.search);
    var qSlug = (params.get('section') || params.get('slug') || '').trim().toLowerCase();
    if (qSlug) return qSlug;

    var path = (global.location.pathname || '').replace(/\/+$/, '');
    var parts = path.split('/').filter(Boolean);
    var idx = parts.indexOf('category');
    if (idx !== -1 && parts[idx + 1] && parts[idx + 1] !== 'index.html') {
      return parts[idx + 1].toLowerCase();
    }
    return 'toys';
  }

  function resolveAssetUrl(url, rootPrefix) {
    if (!url) return rootPrefix + 'assets/art/toys-box.jpg';
    if (url.indexOf('http') === 0 || url.indexOf('data:') === 0 || url.indexOf('/') === 0) {
      return url;
    }
    return rootPrefix + url;
  }

  async function initCategoryPage() {
    var slug = getRequestedSlug();
    var rootPrefix = getRootPrefix();

    var titleEl = document.getElementById('cat-title');
    var badgeEl = document.getElementById('cat-badge');
    var countEl = document.getElementById('cat-count');
    var gridEl = document.getElementById('cat-products-grid');
    var backBtn = document.getElementById('cat-back-btn');

    if (backBtn) {
      backBtn.addEventListener('click', function (e) {
        if (global.history.length > 1 && document.referrer && document.referrer.indexOf(global.location.host) !== -1) {
          e.preventDefault();
          global.history.back();
        }
      });
    }

    if (!SB || !SB.isConfigured || !SB.client) {
      if (gridEl) {
        gridEl.innerHTML = '<div class="chunky-frame" style="padding:28px;grid-column:1/-1;text-align:center;"><p style="margin:0;font-weight:800;">Supabase is not configured.</p></div>';
      }
      return;
    }

    try {
      // Load sections & shop_settings in parallel
      var [secRes, setRes, prodRes] = await Promise.all([
        SB.client.from('sections').select('*').order('sort_order', { ascending: true }),
        SB.client.from('shop_settings').select('*').eq('id', 1).single(),
        SB.client.from('products').select('*').eq('is_visible', true).order('created_at', { ascending: true })
      ]);

      if (setRes.data) {
        global.SUMIT_SHOP_SETTINGS = setRes.data;
        if (setRes.data.accent_color) document.documentElement.style.setProperty('--color-accent', setRes.data.accent_color);
        if (setRes.data.primary_color) document.documentElement.style.setProperty('--color-primary', setRes.data.primary_color);
      }

      var sections = secRes.data || [];
      var matchedSection = sections.find(function (s) {
        return s.id === slug || s.slug === slug;
      });

      var sectionName = matchedSection
        ? matchedSection.name
        : slug.replace(/-/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });

      document.title = sectionName + ' — Sumit Gifts';
      if (titleEl) titleEl.textContent = sectionName;
      if (badgeEl) badgeEl.textContent = 'CATEGORY // ' + sectionName.toUpperCase();

      if (matchedSection && matchedSection.is_visible === false) {
        if (countEl) countEl.textContent = '0 Items';
        gridEl.innerHTML =
          '<div class="chunky-frame" style="padding:36px;grid-column:1/-1;text-align:center;">' +
            '<p style="margin:0;font-family:var(--font-display);font-size:1.3rem;">No products yet</p>' +
          '</div>';
        return;
      }

      var allProducts = prodRes.data || [];
      // Register products in SUMIT_DATA.PRODUCTS for cart & COD checkout
      var map = {};
      allProducts.forEach(function (p) {
        var thumb = (Array.isArray(p.photos) && p.photos.length > 0) ? resolveAssetUrl(p.photos[0], rootPrefix) : (rootPrefix + 'assets/art/toys-box.jpg');
        map[p.id] = {
          id: p.id,
          name: p.name,
          category: p.category,
          price: effectivePrice(p),
          originalPrice: Number(p.price),
          discount_percent: Number(p.discount_percent || 0),
          stock: Number(p.stock || 0),
          unitLabel: p.unit_label || p.category,
          thumb: thumb,
          icon: 'shopping_bag'
        };
      });
      if (DATA) {
        DATA.PRODUCTS = Object.assign({}, DATA.PRODUCTS, map);
      }

      // Filter strictly to THIS section
      var sectionProducts = allProducts.filter(function (p) {
        var pSec = (p.section_id || '').toLowerCase();
        var pCatSlug = String(p.category || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        return pSec === slug || pCatSlug === slug || (matchedSection && pCatSlug === matchedSection.slug);
      });

      if (countEl) {
        countEl.textContent = sectionProducts.length + (sectionProducts.length === 1 ? ' Product' : ' Products');
      }

      if (sectionProducts.length === 0) {
        gridEl.innerHTML =
          '<div class="chunky-frame" style="padding:40px 24px;grid-column:1/-1;text-align:center;">' +
            '<p style="margin:0;font-family:var(--font-display);font-size:1.4rem;">No products yet</p>' +
            '<p style="margin:8px 0 0;color:var(--color-on-surface-variant);">Products added to ' + escapeHtml(sectionName) + ' in the Admin Portal will appear here.</p>' +
          '</div>';
        return;
      }

      gridEl.innerHTML = sectionProducts.map(function (p) {
        var img = resolveAssetUrl(Array.isArray(p.photos) && p.photos[0], rootPrefix);
        var eff = effectivePrice(p);
        var hasDisc = Number(p.discount_percent) > 0;
        var outOfStock = Number(p.stock) <= 0;
        var prodHref = rootPrefix + 'product/?id=' + encodeURIComponent(p.id);

        return (
          '<article class="chunky-frame product-card">' +
            '<a href="' + prodHref + '" class="product-card__art" style="display:block;">' +
              '<img src="' + escapeHtml(img) + '" alt="' + escapeHtml(p.name) + '" width="400" height="220" loading="lazy" style="object-fit:cover;">' +
            '</a>' +
            '<div style="display:flex;flex-direction:column;gap:8px;">' +
              '<div class="product-card__top">' +
                '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                  '<span class="badge badge--green">' + escapeHtml(sectionName.toUpperCase()) + '</span>' +
                  (p.featured ? '<span class="badge badge--accent">FEATURED</span>' : '') +
                  (hasDisc ? '<span class="badge badge--terracotta">-' + p.discount_percent + '%</span>' : '') +
                '</div>' +
                '<span class="product-card__price tabular-nums">' +
                  (hasDisc ? '<s style="font-size:0.78rem;opacity:0.6;margin-right:4px;">' + formatINR(p.price) + '</s>' : '') +
                  formatINR(eff) +
                '</span>' +
              '</div>' +
              '<h2 class="product-card__title"><a href="' + prodHref + '" style="text-decoration:none;color:inherit;">' + escapeHtml(p.name) + '</a></h2>' +
              '<p class="product-card__desc">' + escapeHtml(p.description || '') + '</p>' +
            '</div>' +
            '<footer class="product-card__foot">' +
              '<span class="stock-label">' + (outOfStock ? 'OUT OF STOCK' : ('IN STOCK · ' + p.stock + ' LEFT')) + '</span>' +
              '<button type="button" class="chunky-btn chunky-btn--sm chunky-btn--ink add-to-bag" data-product-id="' + escapeHtml(p.id) + '"' + (outOfStock ? ' disabled' : '') + '>' +
                (outOfStock ? 'Sold Out' : 'Add to Bag') +
              '</button>' +
            '</footer>' +
          '</article>'
        );
      }).join('');

      if (global.SUMIT_CART && typeof global.SUMIT_CART.refresh === 'function') {
        global.SUMIT_CART.refresh();
      }
    } catch (err) {
      if (gridEl) {
        gridEl.innerHTML = '<div class="chunky-frame" style="padding:28px;grid-column:1/-1;text-align:center;"><p style="margin:0;color:var(--color-terracotta);font-weight:800;">Could not load products: ' + escapeHtml(err.message) + '</p></div>';
      }
    }
  }

  document.addEventListener('DOMContentLoaded', initCategoryPage);
})(window);
