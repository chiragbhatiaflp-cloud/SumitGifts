/* ==========================================================================
   Sumit Gifts — Storefront Sync (Auth Header, Dynamic Products & Settings)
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

  function effectivePrice(p) {
    var price = Number(p.price || 0);
    var disc = Number(p.discount_percent || 0);
    if (disc > 0 && disc < 100) {
      return Math.round(price * (100 - disc) / 100);
    }
    return price;
  }

  function formatINR(val) {
    return DATA ? DATA.formatINR(val) : '₹' + Number(val || 0).toLocaleString('en-IN');
  }

  /* ------------------------------------------------------------------------
     1. Header Auth State (Login/Sign Up vs User Menu + Admin Portal Link)
     ------------------------------------------------------------------------ */
  async function syncAuthHeader() {
    var slot = document.getElementById('auth-header-slot');
    var mobileNav = document.getElementById('mobile-nav');
    if (!slot) return;

    function renderLoggedOut() {
      slot.innerHTML =
        '<a href="login.html" class="chunky-btn chunky-btn--sm chunky-btn--secondary">Login</a>' +
        '<a href="signup.html" class="chunky-btn chunky-btn--sm chunky-btn--accent">Sign Up</a>';

      if (mobileNav && !mobileNav.querySelector('[data-mobile-auth]')) {
        var links = document.createElement('div');
        links.setAttribute('data-mobile-auth', '1');
        links.style.cssText = 'display:flex;gap:8px;padding-top:8px;border-top:2px solid var(--color-ink);';
        links.innerHTML =
          '<a href="login.html" class="chunky-btn chunky-btn--sm chunky-btn--secondary" style="flex:1;justify-content:center;">Login</a>' +
          '<a href="signup.html" class="chunky-btn chunky-btn--sm chunky-btn--accent" style="flex:1;justify-content:center;">Sign Up</a>';
        mobileNav.appendChild(links);
      }
    }

    if (!SB || !SB.isConfigured) {
      renderLoggedOut();
      return;
    }

    try {
      var user = await SB.getUser();
      if (!user) {
        renderLoggedOut();
        return;
      }

      var profile = await SB.getProfile();
      var isAdmin = profile && profile.role === 'admin';
      var displayName = (profile && profile.full_name) ? profile.full_name.split(' ')[0] : user.email.split('@')[0];

      slot.innerHTML =
        '<div class="user-menu-wrap">' +
          '<button type="button" id="user-menu-btn" class="chunky-btn chunky-btn--sm chunky-btn--accent" aria-expanded="false">' +
            '<span class="material-symbols-outlined" aria-hidden="true">person</span>' +
            '<span>' + escapeHtml(displayName) + '</span>' +
            '<span class="material-symbols-outlined" aria-hidden="true" style="font-size:18px;">expand_more</span>' +
          '</button>' +
          '<div id="user-dropdown" class="user-dropdown" role="menu">' +
            '<div class="user-dropdown__email">' + escapeHtml(user.email) + '</div>' +
            '<a href="orders.html" class="user-dropdown__item" role="menuitem">' +
              '<span class="material-symbols-outlined" aria-hidden="true">receipt_long</span>' +
              '<span>My Orders</span>' +
            '</a>' +
            (isAdmin
              ? '<a href="admin/" class="user-dropdown__item" role="menuitem" style="background:var(--color-primary-container);">' +
                  '<span class="material-symbols-outlined" aria-hidden="true">admin_panel_settings</span>' +
                  '<span>Admin Portal</span>' +
                '</a>'
              : '') +
            '<button type="button" id="header-logout-btn" class="user-dropdown__item" role="menuitem" style="color:var(--color-terracotta);">' +
              '<span class="material-symbols-outlined" aria-hidden="true">logout</span>' +
              '<span>Logout</span>' +
            '</button>' +
          '</div>' +
        '</div>';

      var btn = document.getElementById('user-menu-btn');
      var menu = document.getElementById('user-dropdown');
      var logoutBtn = document.getElementById('header-logout-btn');

      if (btn && menu) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          var open = menu.classList.toggle('is-open');
          btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        document.addEventListener('click', function () {
          menu.classList.remove('is-open');
          btn.setAttribute('aria-expanded', 'false');
        });
      }

      if (logoutBtn) {
        logoutBtn.addEventListener('click', function () {
          SB.signOut('index.html');
        });
      }

      if (mobileNav && !mobileNav.querySelector('[data-mobile-auth]')) {
        var mDiv = document.createElement('div');
        mDiv.setAttribute('data-mobile-auth', '1');
        mDiv.style.cssText = 'display:flex;flex-direction:column;gap:8px;padding-top:8px;border-top:2px solid var(--color-ink);';
        mDiv.innerHTML =
          '<a href="orders.html">My Orders</a>' +
          (isAdmin ? '<a href="admin/">Admin Portal</a>' : '') +
          '<button type="button" id="mobile-logout-btn" class="chunky-btn chunky-btn--sm chunky-btn--secondary">Logout</button>';
        mobileNav.appendChild(mDiv);
        var mOut = document.getElementById('mobile-logout-btn');
        if (mOut) mOut.addEventListener('click', function () { SB.signOut('index.html'); });
      }
    } catch (err) {
      renderLoggedOut();
    }
  }

  /* ------------------------------------------------------------------------
     2. Sync Shop Settings (Colours, Logo, Banner, Headings, Footer, Delivery)
     ------------------------------------------------------------------------ */
  async function syncShopSettings() {
    if (!SB || !SB.isConfigured || !SB.client) return;
    try {
      var res = await SB.client.from('shop_settings').select('*').eq('id', 1).single();
      if (res.error || !res.data) return;
      var s = res.data;
      global.SUMIT_SHOP_SETTINGS = s;

      // Apply live colours
      if (s.accent_color) document.documentElement.style.setProperty('--color-accent', s.accent_color);
      if (s.primary_color) document.documentElement.style.setProperty('--color-primary', s.primary_color);

      // Brand name, tagline & logo
      var brandName = document.querySelector('.brand__name');
      if (brandName && s.shop_name) brandName.textContent = s.shop_name;
      var brandTag = document.querySelector('.brand__tag');
      if (brandTag && s.tagline) brandTag.textContent = s.tagline;
      if (s.logo_url) {
        var mark = document.querySelector('.brand__mark');
        if (mark) {
          mark.innerHTML = '<img src="' + escapeHtml(s.logo_url) + '" alt="' + escapeHtml(s.shop_name || 'Logo') + '" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;">';
        }
      }

      // Announcement bar
      var announceInner = document.querySelector('.announce-bar__inner');
      if (announceInner && s.announcement_text && s.open_hours) {
        announceInner.innerHTML =
          '<span>' + escapeHtml(s.announcement_text) + (s.is_shop_open === false ? ' · CURRENTLY CLOSED FOR ONLINE ORDERS' : '') + '</span>' +
          '<span>' + escapeHtml(s.open_hours) + '</span>';
      }

      // Hero banner
      var heroTitle = document.getElementById('hero-heading');
      if (heroTitle && s.banner_title) heroTitle.textContent = s.banner_title;

      var heroDesc = document.querySelector('.hero__desc');
      if (heroDesc && s.banner_subtitle) heroDesc.textContent = s.banner_subtitle;

      if (s.banner_image_url) {
        var fallbackImg = document.querySelector('.hero__fallback-img');
        if (fallbackImg) fallbackImg.src = s.banner_image_url;
      }

      // Headings
      var h = s.headings_json || {};
      var deptHeading = document.getElementById('dept-heading');
      if (deptHeading && h.departments) deptHeading.textContent = h.departments;
      var sportsHeading = document.getElementById('sports-heading');
      if (sportsHeading && h.sports) sportsHeading.textContent = h.sports;
      var toysHeading = document.querySelector('#toys .section-heading');
      if (toysHeading && h.toys) toysHeading.textContent = h.toys;
      var essHeading = document.querySelector('#essentials .section-heading');
      if (essHeading && h.essentials) essHeading.textContent = h.essentials;

      // Footer & Contact
      var footerBottom = document.querySelector('.footer-bottom span:first-child');
      if (footerBottom && s.footer_text) footerBottom.textContent = s.footer_text;
      if (s.phone) {
        document.querySelectorAll('a[href^="tel:"]').forEach(function (a) {
          a.href = 'tel:' + s.phone.replace(/\s+/g, '');
        });
      }
    } catch (e) {
      // Keep default HTML on failure
    }
  }

  /* ------------------------------------------------------------------------
     2b. Sync Sections Visibility & Titles
     ------------------------------------------------------------------------ */
  async function syncSections() {
    if (!SB || !SB.isConfigured || !SB.client) return;
    try {
      var res = await SB.client.from('sections').select('*').order('sort_order', { ascending: true });
      if (res.error || !Array.isArray(res.data)) return;
      res.data.forEach(function (sec) {
        var el = null;
        if (sec.id === 'toys') el = document.getElementById('toys');
        else if (sec.id === 'essentials') el = document.getElementById('essentials');
        else if (sec.id === 'sports') el = document.getElementById('sports');
        else if (sec.id === 'custom-printing') el = document.getElementById('printing');
        if (el) {
          el.style.display = sec.is_visible ? '' : 'none';
        }
      });
    } catch (e) {
      // ignore
    }
  }

  /* ------------------------------------------------------------------------
     3. Sync Visible Products from Supabase into Categories (Toys, Essentials, Sports)
     ------------------------------------------------------------------------ */
  async function syncProducts() {
    if (!SB || !SB.isConfigured || !SB.client) return;
    try {
      var res = await SB.client
        .from('products')
        .select('*')
        .eq('is_visible', true)
        .order('created_at', { ascending: true });

      if (res.error || !Array.isArray(res.data) || res.data.length === 0) return;

      // Update global SUMIT_DATA.PRODUCTS so cart & modal use live DB prices & discounts
      var map = {};
      res.data.forEach(function (p) {
        var thumb = (Array.isArray(p.photos) && p.photos.length > 0) ? p.photos[0] : 'assets/art/toys-box.jpg';
        var eff = effectivePrice(p);
        map[p.id] = {
          id: p.id,
          name: p.name,
          category: p.category,
          price: eff,
          originalPrice: Number(p.price),
          discount_percent: Number(p.discount_percent || 0),
          stock: Number(p.stock || 0),
          unitLabel: p.unit_label || p.category,
          thumb: thumb,
          icon: p.category === 'Sports' ? 'sports_cricket' : (p.category === 'Toys' ? 'toys' : 'inventory_2')
        };
      });

      if (DATA) {
        DATA.PRODUCTS = Object.assign({}, DATA.PRODUCTS, map);
      }

      // Render Sports Grid
      var sportsGrid = document.querySelector('#sports .sports__grid');
      var sportsItems = res.data.filter(function (p) { return p.section_id === 'sports' || p.category === 'Sports'; });
      if (sportsGrid && sportsItems.length > 0) {
        sportsGrid.innerHTML = sportsItems.map(function (p) {
          var img = (Array.isArray(p.photos) && p.photos[0]) || 'assets/art/sports-cricket.svg';
          var eff = effectivePrice(p);
          var hasDisc = Number(p.discount_percent) > 0;
          var outOfStock = Number(p.stock) <= 0;
          return (
            '<article class="chunky-frame product-card">' +
              '<div class="product-card__art">' +
                '<img src="' + escapeHtml(img) + '" alt="' + escapeHtml(p.name) + '" width="400" height="200" loading="lazy" style="object-fit:cover;">' +
              '</div>' +
              '<div style="display:flex;flex-direction:column;gap:8px;">' +
                '<div class="product-card__top">' +
                  '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                    '<span class="badge badge--green">' + escapeHtml(p.sub_badge || 'SPORTS') + '</span>' +
                    (p.featured ? '<span class="badge badge--accent">FEATURED</span>' : '') +
                  '</div>' +
                  '<span class="product-card__price tabular-nums">' +
                    (hasDisc ? '<s style="font-size:0.78rem;opacity:0.6;margin-right:4px;">' + formatINR(p.price) + '</s>' : '') +
                    formatINR(eff) +
                  '</span>' +
                '</div>' +
                '<h3 class="product-card__title">' + escapeHtml(p.name) + '</h3>' +
                '<p class="product-card__desc">' + escapeHtml(p.description) + '</p>' +
              '</div>' +
              '<footer class="product-card__foot">' +
                '<span class="stock-label">' + (outOfStock ? 'OUT OF STOCK' : escapeHtml(p.unit_label || ('IN STOCK (' + p.stock + ')'))) + '</span>' +
                '<button type="button" class="chunky-btn chunky-btn--sm chunky-btn--ink add-to-bag" data-product-id="' + escapeHtml(p.id) + '"' + (outOfStock ? ' disabled' : '') + '>' +
                  (outOfStock ? 'Sold Out' : 'Add to Bag') +
                '</button>' +
              '</footer>' +
            '</article>'
          );
        }).join('');
      }

      // Render Toys Mini-Items
      var toysList = document.querySelector('#toys .mini-items');
      var toysItems = res.data.filter(function (p) { return p.section_id === 'toys' || p.category === 'Toys'; });
      if (toysList && toysItems.length > 0) {
        toysList.innerHTML = toysItems.map(function (p) {
          var eff = effectivePrice(p);
          var outOfStock = Number(p.stock) <= 0;
          return (
            '<div class="mini-item stack-item">' +
              '<div>' +
                '<p class="mini-item__name">' + escapeHtml(p.name) + '</p>' +
                '<p class="mini-item__price tabular-nums">' + formatINR(eff) +
                  (Number(p.discount_percent) > 0 ? ' <span class="badge badge--accent" style="font-size:0.62rem;">-' + p.discount_percent + '%</span>' : '') +
                '</p>' +
              '</div>' +
              '<button type="button" class="chunky-btn chunky-btn--sm chunky-btn--secondary add-to-bag" data-product-id="' + escapeHtml(p.id) + '"' + (outOfStock ? ' disabled' : '') + '>' +
                (outOfStock ? 'Sold Out' : 'Add') +
              '</button>' +
            '</div>'
          );
        }).join('');
      }

      // Render Essentials Mini-Items
      var essList = document.querySelector('#essentials .mini-items');
      var essItems = res.data.filter(function (p) { return p.category === 'Essentials'; });
      if (essList && essItems.length > 0) {
        essList.innerHTML = essItems.map(function (p) {
          var eff = effectivePrice(p);
          var outOfStock = Number(p.stock) <= 0;
          return (
            '<div class="mini-item stack-item">' +
              '<div>' +
                '<p class="mini-item__name">' + escapeHtml(p.name) + '</p>' +
                '<p class="mini-item__price tabular-nums">' + formatINR(eff) +
                  (Number(p.discount_percent) > 0 ? ' <span class="badge badge--accent" style="font-size:0.62rem;">-' + p.discount_percent + '%</span>' : '') +
                '</p>' +
              '</div>' +
              '<button type="button" class="chunky-btn chunky-btn--sm chunky-btn--secondary add-to-bag" data-product-id="' + escapeHtml(p.id) + '"' + (outOfStock ? ' disabled' : '') + '>' +
                (outOfStock ? 'Sold Out' : 'Add') +
              '</button>' +
            '</div>'
          );
        }).join('');
      }

      if (global.SUMIT_CART && typeof global.SUMIT_CART.refresh === 'function') {
        global.SUMIT_CART.refresh();
      }
    } catch (e) {
      // Keep static fallback cards if offline or unconfigured
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    syncAuthHeader();
    syncShopSettings();
    syncSections();
    syncProducts();
  });
})(window);
