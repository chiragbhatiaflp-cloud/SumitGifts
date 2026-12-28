/* ==========================================================================
   Sumit Gifts — Secure Admin Portal (Built-in Auth, Inactivity Timeout, 7 Sections)
   ========================================================================== */

(function (global) {
  'use strict';

  var SB = global.SUMIT_SUPABASE;
  var ADMIN_EMAIL = 'chiragbhatiaflp@gmail.com';
  var INACTIVITY_MS = 15 * 60 * 1000; // 15 minutes

  var state = {
    products: [],
    sections: [],
    orders: [],
    customers: [],
    reviews: [],
    settings: null,
    productFilter: 'ALL',
    productSearch: '',
    orderStatusFilter: 'ALL',
    orderSearch: '',
    editingPhotos: [],
    inactivityTimer: null
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatINR(val) {
    return '₹' + Number(val || 0).toLocaleString('en-IN');
  }

  function showAlert(type, msg) {
    var el = document.getElementById('admin-alert');
    if (!el) return;
    el.className = 'auth-alert is-visible auth-alert--' + type;
    el.textContent = msg;
    setTimeout(function () { el.className = 'auth-alert'; }, 4500);
  }

  function showGateAlert(type, msg) {
    var el = document.getElementById('gate-alert');
    if (!el) return;
    el.className = 'auth-alert is-visible auth-alert--' + type;
    el.textContent = msg;
  }

  function setLoading(on) {
    var pill = document.getElementById('admin-loading-pill');
    if (pill) pill.hidden = !on;
  }

  function slugify(text) {
    return String(text || 'item').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }

  /* ------------------------------------------------------------------------
     Inactivity Auto-Logout
     ------------------------------------------------------------------------ */
  function startInactivityWatcher() {
    function resetTimer() {
      clearTimeout(state.inactivityTimer);
      state.inactivityTimer = setTimeout(async function () {
        await SB.signOut();
        global.location.reload();
      }, INACTIVITY_MS);
    }

    ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'].forEach(function (evt) {
      document.addEventListener(evt, resetTimer, { passive: true });
    });
    resetTimer();
  }

  /* ------------------------------------------------------------------------
     Built-in /admin Auth Gate (Login + OTP Reset, Access Denied for Customers)
     ------------------------------------------------------------------------ */
  async function initGate() {
    var gate = document.getElementById('admin-gate');
    var shell = document.getElementById('admin-shell');
    var gateMsg = document.getElementById('admin-gate-msg');
    var deniedBox = document.getElementById('gate-denied');
    var loginForm = document.getElementById('gate-login-form');
    var resetWrap = document.getElementById('gate-reset-wrap');

    function showLoginView(msg) {
      gateMsg.textContent = msg || 'Sign in with your administrator credentials.';
      gate.hidden = false;
      gate.style.display = 'flex';
      shell.hidden = true;
      shell.style.display = 'none';
      deniedBox.hidden = true;
      resetWrap.hidden = true;
      loginForm.hidden = false;
    }

    function openAdminShell(profile) {
      document.getElementById('admin-email-badge').textContent = profile.email;
      gate.hidden = true;
      gate.style.display = 'none';
      shell.hidden = false;
      shell.style.display = 'grid';
      startInactivityWatcher();
    }

    if (!SB || !SB.isConfigured || !SB.client) {
      gateMsg.textContent = 'Supabase is not configured in js/supabase-config.js.';
      return false;
    }

    var user = await SB.getUser();
    if (!user) {
      showLoginView();
    } else {
      var profile = await SB.getProfile();
      if (!profile || profile.role !== 'admin' || String(profile.email).toLowerCase() !== ADMIN_EMAIL) {
        gateMsg.textContent = 'Signed in as ' + user.email;
        gate.hidden = false;
        gate.style.display = 'flex';
        shell.hidden = true;
        shell.style.display = 'none';
        loginForm.hidden = true;
        resetWrap.hidden = true;
        deniedBox.hidden = false;
      } else {
        openAdminShell(profile);
        return true;
      }
    }

    document.getElementById('gate-logout-btn').addEventListener('click', async function () {
      await SB.signOut();
      global.location.reload();
    });

    document.getElementById('gate-show-reset').addEventListener('click', function () {
      loginForm.hidden = true;
      resetWrap.hidden = false;
      document.getElementById('gate-alert').className = 'auth-alert';
    });

    document.getElementById('gate-back-login').addEventListener('click', function () {
      showLoginView();
      document.getElementById('gate-alert').className = 'auth-alert';
    });

    loginForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      var email = (document.getElementById('gate-email').value || '').trim().toLowerCase();
      var pass = document.getElementById('gate-password').value || '';
      var btn = document.getElementById('gate-login-btn');

      if (email !== ADMIN_EMAIL) {
        showGateAlert('error', 'Only ' + ADMIN_EMAIL + ' can access /admin.');
        return;
      }
      if (!pass) {
        showGateAlert('error', 'Please enter your password.');
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Signing in...';
      try {
        var res = await SB.client.auth.signInWithPassword({ email: email, password: pass });
        if (res.error) {
          showGateAlert('error', res.error.message || 'Invalid email or password.');
          btn.disabled = false;
          btn.textContent = 'Sign In to Admin Portal';
          return;
        }
        var profile = await SB.getProfile();
        if (!profile || profile.role !== 'admin') {
          showGateAlert('error', 'Signed in, but this account does not have admin role in public.profiles.');
          btn.disabled = false;
          btn.textContent = 'Sign In to Admin Portal';
          return;
        }
        openAdminShell(profile);
        await loadAllData();
        wireAdminEvents();
      } catch (err) {
        showGateAlert('error', err.message || 'Sign in failed.');
        btn.disabled = false;
        btn.textContent = 'Sign In to Admin Portal';
      }
    });

    document.getElementById('gate-reset-req-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var btn = document.getElementById('gate-send-otp-btn');
      btn.disabled = true;
      btn.textContent = 'Sending OTP...';
      var res = await SB.client.auth.resetPasswordForEmail(ADMIN_EMAIL);
      btn.disabled = false;
      btn.textContent = 'Send 6-Digit Reset OTP';
      if (res.error) {
        showGateAlert('error', res.error.message);
        return;
      }
      document.getElementById('gate-reset-req-form').hidden = true;
      document.getElementById('gate-reset-verify-form').hidden = false;
      showGateAlert('info', '6-digit reset OTP sent to ' + ADMIN_EMAIL + '.');
    });

    document.getElementById('gate-reset-verify-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var token = (document.getElementById('gate-reset-otp').value || '').replace(/\D/g, '');
      var newPass = document.getElementById('gate-reset-newpass').value || '';
      if (token.length !== 6) { showGateAlert('error', 'Enter the 6-digit OTP.'); return; }
      if (newPass.length < 6) { showGateAlert('error', 'Password must be at least 6 characters.'); return; }

      var btn = document.getElementById('gate-reset-save-btn');
      btn.disabled = true;
      var vRes = await SB.client.auth.verifyOtp({ email: ADMIN_EMAIL, token: token, type: 'recovery' });
      if (vRes.error) {
        showGateAlert('error', vRes.error.message);
        btn.disabled = false;
        return;
      }
      var uRes = await SB.client.auth.updateUser({ password: newPass });
      if (uRes.error) {
        showGateAlert('error', uRes.error.message);
        btn.disabled = false;
        return;
      }
      await SB.client.auth.signOut();
      showGateAlert('success', 'Password updated! Please sign in now.');
      setTimeout(function () { global.location.reload(); }, 1000);
    });

    return false;
  }

  /* ------------------------------------------------------------------------
     Load All Data
     ------------------------------------------------------------------------ */
  async function loadAllData() {
    setLoading(true);
    try {
      var [pRes, sRes, oRes, cRes, setRes, revRes] = await Promise.all([
        SB.client.from('products').select('*').order('created_at', { ascending: false }),
        SB.client.from('sections').select('*').order('sort_order', { ascending: true }),
        SB.client.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }),
        SB.client.from('profiles').select('*').order('created_at', { ascending: false }),
        SB.client.from('shop_settings').select('*').eq('id', 1).single(),
        SB.client.from('product_reviews').select('*').order('created_at', { ascending: false })
      ]);

      if (pRes.error) showAlert('error', pRes.error.message);
      if (oRes.error) showAlert('error', oRes.error.message);

      state.products = pRes.data || [];
      state.sections = sRes.data || [];
      state.orders = oRes.data || [];
      state.customers = cRes.data || [];
      state.settings = setRes.data || null;
      state.reviews = revRes.data || [];

      renderDashboard();
      renderProductFiltersAndSelect();
      renderProducts();
      renderReviewsModeration();
      renderSections();
      renderOrders();
      renderCustomers();
      renderWebsiteContent();
      renderSettings();
    } finally {
      setLoading(false);
    }
  }

  /* ------------------------------------------------------------------------
     1. Dashboard
     ------------------------------------------------------------------------ */
  function renderDashboard() {
    var orders = state.orders;
    var pending = orders.filter(function (o) {
      return o.status === 'Pending' || o.status === 'Confirmed' || o.status === 'Packed';
    });
    var sales = orders
      .filter(function (o) { return o.status !== 'Cancelled'; })
      .reduce(function (sum, o) { return sum + Number(o.total || 0); }, 0);
    var lowStock = state.products.filter(function (p) { return Number(p.stock) <= 5; });

    document.getElementById('stat-total-orders').textContent = String(orders.length);
    document.getElementById('stat-pending-orders').textContent = String(pending.length);
    document.getElementById('stat-total-sales').textContent = formatINR(sales);
    document.getElementById('stat-low-stock').textContent = String(lowStock.length);

    var lowEl = document.getElementById('dash-low-stock-list');
    lowEl.innerHTML = lowStock.length === 0
      ? '<p style="margin:0;color:var(--color-on-surface-variant);">All products have healthy stock levels.</p>'
      : lowStock.map(function (p) {
          return (
            '<div class="order-card__item">' +
              '<span><strong>' + escapeHtml(p.name) + '</strong> (' + escapeHtml(p.category) + ')</span>' +
              '<span class="badge badge--terracotta">Stock: ' + p.stock + '</span>' +
            '</div>'
          );
        }).join('');

    var recentEl = document.getElementById('dash-recent-orders');
    var recent = orders.slice(0, 6);
    if (recent.length === 0) {
      recentEl.innerHTML = '<p style="margin:0;">No orders placed yet.</p>';
      return;
    }

    recentEl.innerHTML =
      '<table class="admin-table">' +
        '<thead><tr><th>Order #</th><th>Customer</th><th>Total</th><th>Status</th><th>Date</th></tr></thead>' +
        '<tbody>' +
        recent.map(function (o) {
          return (
            '<tr' + (o.status === 'Pending' ? ' class="order-row--new"' : '') + '>' +
              '<td><strong>' + escapeHtml(o.order_number) + '</strong></td>' +
              '<td>' + escapeHtml(o.customer_name) + '<br><small>' + escapeHtml(o.customer_phone) + '</small></td>' +
              '<td class="tabular-nums"><strong>' + formatINR(o.total) + '</strong></td>' +
              '<td><span class="badge ' + (o.status === 'Pending' ? 'badge--accent' : 'badge--surface') + '">' + escapeHtml(o.status) + '</span></td>' +
              '<td>' + new Date(o.created_at).toLocaleDateString('en-IN') + '</td>' +
            '</tr>'
          );
        }).join('') +
        '</tbody>' +
      '</table>';
  }

  /* ------------------------------------------------------------------------
     2. Products (Search, Filters, Featured, Hide/Show, Delete with Confirm)
     ------------------------------------------------------------------------ */
  function renderProductFiltersAndSelect() {
    var filtersEl = document.getElementById('product-cat-filters');
    var secSelect = document.getElementById('prod-section');

    var pills = [
      { id: 'ALL', label: 'All' },
      { id: 'FEATURED', label: 'Featured' },
      { id: 'HIDDEN', label: 'Hidden' },
      { id: 'LOW', label: 'Low Stock' }
    ].concat(state.sections.map(function (s) {
      return { id: 'SEC:' + s.id, label: s.name };
    }));

    filtersEl.innerHTML = pills.map(function (p) {
      return '<button type="button" class="filter-pill ' + (state.productFilter === p.id ? 'is-active' : '') + '" data-pfilter="' + escapeHtml(p.id) + '">' + escapeHtml(p.label) + '</button>';
    }).join('');

    secSelect.innerHTML = state.sections.map(function (s) {
      return '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.name) + '</option>';
    }).join('');
  }

  function renderProducts() {
    var grid = document.getElementById('admin-products-grid');
    var q = state.productSearch.toLowerCase();

    var list = state.products.filter(function (p) {
      if (state.productFilter === 'FEATURED' && !p.featured) return false;
      if (state.productFilter === 'HIDDEN' && p.is_visible) return false;
      if (state.productFilter === 'LOW' && Number(p.stock) > 5) return false;
      if (state.productFilter.indexOf('SEC:') === 0) {
        var sid = state.productFilter.slice(4);
        if (p.section_id !== sid && slugify(p.category) !== sid) return false;
      }
      if (q && String(p.name || '').toLowerCase().indexOf(q) === -1 && String(p.description || '').toLowerCase().indexOf(q) === -1) {
        return false;
      }
      return true;
    });

    if (list.length === 0) {
      grid.innerHTML = '<p style="margin:0;">No products match your search/filter.</p>';
      return;
    }

    grid.innerHTML = list.map(function (p) {
      var img = (Array.isArray(p.photos) && p.photos[0]) || '../assets/art/toys-box.jpg';
      if (img.indexOf('http') !== 0 && img.indexOf('../') !== 0) img = '../' + img;
      return (
        '<article class="admin-product-card">' +
          '<img class="admin-product-card__img" src="' + escapeHtml(img) + '" alt="' + escapeHtml(p.name) + '">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
            '<span class="badge badge--blue">' + escapeHtml(p.category) + '</span>' +
            (p.featured ? '<span class="badge badge--accent">Featured</span>' : '') +
            '<span class="badge ' + (p.is_visible ? 'badge--green-solid' : 'badge--terracotta') + '">' + (p.is_visible ? 'Visible' : 'Hidden') + '</span>' +
          '</div>' +
          '<h3 style="margin:0;font-family:var(--font-display);font-size:1.1rem;">' + escapeHtml(p.name) + '</h3>' +
          '<div style="display:flex;justify-content:space-between;font-weight:800;" class="tabular-nums">' +
            '<span>' + formatINR(p.price) + (p.discount_percent > 0 ? ' (-' + p.discount_percent + '%)' : '') + '</span>' +
            '<span>Stock: ' + p.stock + '</span>' +
          '</div>' +
          '<div style="display:flex;gap:6px;margin-top:auto;flex-wrap:wrap;">' +
            '<button type="button" class="chunky-btn chunky-btn--sm chunky-btn--secondary" data-edit-prod="' + escapeHtml(p.id) + '" style="flex:1;justify-content:center;">Edit</button>' +
            '<button type="button" class="chunky-btn chunky-btn--sm chunky-btn--accent" data-toggle-prod="' + escapeHtml(p.id) + '">' + (p.is_visible ? 'Hide' : 'Show') + '</button>' +
            '<button type="button" class="chunky-btn chunky-btn--sm chunky-btn--ink" data-del-prod="' + escapeHtml(p.id) + '">Delete</button>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  function openProductModal(product) {
    var modal = document.getElementById('product-modal');
    document.getElementById('product-modal-title').textContent = product ? 'Edit Product' : 'Add Product';
    document.getElementById('prod-id').value = product ? product.id : '';
    document.getElementById('prod-name').value = product ? product.name : '';
    document.getElementById('prod-section').value = product ? (product.section_id || slugify(product.category)) : (state.sections[0] ? state.sections[0].id : 'toys');
    document.getElementById('prod-price').value = product ? product.price : '';
    document.getElementById('prod-discount').value = product ? (product.discount_percent || 0) : 0;
    document.getElementById('prod-stock').value = product ? product.stock : 10;
    document.getElementById('prod-unit').value = product ? (product.unit_label || '') : '';
    document.getElementById('prod-desc').value = product ? (product.description || '') : '';
    var specsArr = (product && Array.isArray(product.specs)) ? product.specs : [];
    document.getElementById('prod-specs').value = specsArr.map(function (sp) { return sp.label + ': ' + sp.value; }).join('\n');
    document.getElementById('prod-visible').checked = product ? Boolean(product.is_visible) : true;
    document.getElementById('prod-featured').checked = product ? Boolean(product.featured) : false;
    document.getElementById('prod-photos').value = '';

    state.editingPhotos = (product && Array.isArray(product.photos)) ? product.photos.slice() : [];
    renderAdminPhotoPreviews();

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function renderAdminPhotoPreviews() {
    document.getElementById('prod-photos-preview').innerHTML = state.editingPhotos.map(function (url, idx) {
      var src = (url.indexOf('http') === 0 || url.indexOf('../') === 0) ? url : '../' + url;
      return (
        '<div style="position:relative;display:inline-block;">' +
          '<img src="' + escapeHtml(src) + '" class="photo-preview-thumb" alt="Product">' +
          '<button type="button" data-rm-photo="' + idx + '" aria-label="Remove photo" style="position:absolute;top:-6px;right:-6px;width:22px;height:22px;border-radius:50%;border:2px solid #111;background:#ffe135;font-weight:800;cursor:pointer;line-height:1;">×</button>' +
        '</div>'
      );
    }).join('');
  }

  function renderReviewsModeration() {
    var wrap = document.getElementById('admin-reviews-list');
    if (!wrap) return;
    if (state.reviews.length === 0) {
      wrap.innerHTML = '<p style="margin:0;color:var(--color-on-surface-variant);">No customer reviews yet.</p>';
      return;
    }
    wrap.innerHTML = state.reviews.map(function (r) {
      var prod = state.products.find(function (p) { return p.id === r.product_id; });
      return (
        '<div class="order-card__item" style="flex-wrap:wrap;align-items:center;">' +
          '<div style="flex:1;min-width:220px;">' +
            '<strong>' + escapeHtml(prod ? prod.name : r.product_id) + '</strong> · <span class="badge badge--accent">' + r.rating + ' ★</span> ' +
            '<span class="badge ' + (r.is_hidden ? 'badge--terracotta' : 'badge--green-solid') + '">' + (r.is_hidden ? 'Hidden' : 'Visible') + '</span>' +
            '<div style="font-size:0.86rem;margin-top:4px;"><strong>' + escapeHtml(r.reviewer_name) + ':</strong> ' + escapeHtml(r.comment) + '</div>' +
          '</div>' +
          '<button type="button" class="chunky-btn chunky-btn--sm ' + (r.is_hidden ? 'chunky-btn--green' : 'chunky-btn--ink') + '" data-mod-review="' + r.id + '">' +
            (r.is_hidden ? 'Unhide' : 'Hide Review') +
          '</button>' +
        '</div>'
      );
    }).join('');
  }

  function closeProductModal() {
    var modal = document.getElementById('product-modal');
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }

  async function uploadFilesToBucket(bucket, files) {
    var urls = [];
    for (var i = 0; i < files.length; i++) {
      var file = files[i];
      var ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
      var path = Date.now() + '-' + i + '-' + Math.random().toString(36).slice(2, 7) + '.' + ext;
      var up = await SB.client.storage.from(bucket).upload(path, file, { upsert: true });
      if (up.error) throw up.error;
      var pub = SB.client.storage.from(bucket).getPublicUrl(path);
      urls.push(pub.data.publicUrl);
    }
    return urls;
  }

  async function handleProductSave(e) {
    e.preventDefault();
    var btn = document.getElementById('prod-save-btn');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
      var id = document.getElementById('prod-id').value.trim();
      var name = document.getElementById('prod-name').value.trim();
      var sectionId = document.getElementById('prod-section').value;
      var secObj = state.sections.find(function (s) { return s.id === sectionId; });
      var categoryName = secObj ? secObj.name : sectionId;
      var photos = state.editingPhotos.slice();
      var fileInput = document.getElementById('prod-photos');

      if (fileInput.files && fileInput.files.length > 0) {
        var uploaded = await uploadFilesToBucket('product-images', fileInput.files);
        photos = uploaded.concat(photos);
      }

      var specsRaw = document.getElementById('prod-specs').value || '';
      var specs = specsRaw.split(/\r?\n/).map(function (line) {
        var idx = line.indexOf(':');
        if (idx === -1) return null;
        return { label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() };
      }).filter(function (x) { return x && x.label && x.value; });

      var payload = {
        id: id || (slugify(name) + '-' + Date.now().toString().slice(-4)),
        name: name,
        category: categoryName,
        section_id: sectionId,
        sub_badge: categoryName.toUpperCase(),
        price: Number(document.getElementById('prod-price').value || 0),
        discount_percent: Number(document.getElementById('prod-discount').value || 0),
        stock: Number(document.getElementById('prod-stock').value || 0),
        unit_label: document.getElementById('prod-unit').value.trim(),
        description: document.getElementById('prod-desc').value.trim(),
        specs: specs,
        is_visible: document.getElementById('prod-visible').checked,
        featured: document.getElementById('prod-featured').checked,
        photos: photos,
        updated_at: new Date().toISOString()
      };

      var res = id
        ? await SB.client.from('products').update(payload).eq('id', id)
        : await SB.client.from('products').insert(payload);

      if (res.error) throw res.error;
      closeProductModal();
      showAlert('success', 'Product saved successfully.');
      await loadAllData();
    } catch (err) {
      showAlert('error', err.message || 'Could not save product.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save Product';
    }
  }

  /* ------------------------------------------------------------------------
     3. Sections (Add, Rename, Reorder, Hide)
     ------------------------------------------------------------------------ */
  function renderSections() {
    var listEl = document.getElementById('admin-sections-list');
    listEl.innerHTML = state.sections.map(function (s, idx) {
      return (
        '<div class="order-card__item" style="flex-wrap:wrap;align-items:center;">' +
          '<div style="display:flex;align-items:center;gap:10px;flex:1;min-width:200px;">' +
            '<span class="badge badge--surface">#' + (idx + 1) + '</span>' +
            '<input type="text" class="chunky-input" style="max-width:240px;padding:7px 10px;" value="' + escapeHtml(s.name) + '" data-sec-name="' + escapeHtml(s.id) + '">' +
            '<span class="badge ' + (s.is_visible ? 'badge--green-solid' : 'badge--terracotta') + '">' + (s.is_visible ? 'Visible' : 'Hidden') + '</span>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button type="button" class="chunky-btn chunky-btn--sm chunky-btn--secondary" data-sec-save="' + escapeHtml(s.id) + '">Rename</button>' +
            '<button type="button" class="chunky-btn chunky-btn--sm chunky-btn--secondary" data-sec-up="' + escapeHtml(s.id) + '"' + (idx === 0 ? ' disabled' : '') + '>↑</button>' +
            '<button type="button" class="chunky-btn chunky-btn--sm chunky-btn--secondary" data-sec-down="' + escapeHtml(s.id) + '"' + (idx === state.sections.length - 1 ? ' disabled' : '') + '>↓</button>' +
            '<button type="button" class="chunky-btn chunky-btn--sm chunky-btn--accent" data-sec-toggle="' + escapeHtml(s.id) + '">' + (s.is_visible ? 'Hide' : 'Show') + '</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  /* ------------------------------------------------------------------------
     4. Orders & Uploaded Print Designs
     ------------------------------------------------------------------------ */
  function renderOrders() {
    var listEl = document.getElementById('admin-orders-list');
    var q = state.orderSearch.toLowerCase();

    var filtered = state.orders.filter(function (o) {
      if (state.orderStatusFilter !== 'ALL' && o.status !== state.orderStatusFilter) return false;
      if (!q) return true;
      return (
        String(o.order_number || '').toLowerCase().indexOf(q) !== -1 ||
        String(o.customer_name || '').toLowerCase().indexOf(q) !== -1 ||
        String(o.customer_phone || '').toLowerCase().indexOf(q) !== -1 ||
        String(o.customer_email || '').toLowerCase().indexOf(q) !== -1
      );
    });

    if (filtered.length === 0) {
      listEl.innerHTML = '<p style="margin:0;">No matching orders found.</p>';
      return;
    }

    var statuses = ['Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
    var payStatuses = ['Pending', 'Paid', 'Refunded'];

    listEl.innerHTML = filtered.map(function (o) {
      var isPending = o.status === 'Pending';
      var dateStr = new Date(o.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
      var itemsHtml = (o.order_items || []).map(function (it) {
        return (
          '<div class="order-card__item" style="flex-wrap:wrap;">' +
            '<div>' +
              '<strong>' + escapeHtml(it.product_name) + '</strong> × ' + it.quantity +
              (it.custom_note ? '<div style="font-size:0.8rem;color:var(--color-primary);">Custom: ' + escapeHtml(it.custom_note) + '</div>' : '') +
              (it.design_url ? '<div style="margin-top:4px;"><a href="' + escapeHtml(it.design_url) + '" target="_blank" rel="noopener" class="badge badge--accent">View Uploaded Print Design ↗</a></div>' : '') +
            '</div>' +
            '<span class="tabular-nums" style="font-weight:800;">' + formatINR(it.line_total) + '</span>' +
          '</div>'
        );
      }).join('');

      return (
        '<article class="order-card ' + (isPending ? 'order-card-admin--new' : '') + '">' +
          '<div class="order-card__head">' +
            '<div>' +
              '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<strong style="font-family:var(--font-display);font-size:1.15rem;">' + escapeHtml(o.order_number) + '</strong>' +
                (isPending ? '<span class="badge badge--accent">PENDING</span>' : '') +
                '<span class="badge badge--surface">' + escapeHtml(dateStr) + '</span>' +
              '</div>' +
              '<div style="font-size:0.9rem;margin-top:4px;">' +
                '<strong>' + escapeHtml(o.customer_name) + '</strong> · ' + escapeHtml(o.customer_phone) + ' · ' + escapeHtml(o.customer_email) +
              '</div>' +
              '<div style="font-size:0.86rem;color:var(--color-on-surface-variant);">' + escapeHtml(o.shipping_address) + '</div>' +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
              '<select class="chunky-input" style="width:auto;padding:6px 10px;" data-order-status="' + o.id + '">' +
                statuses.map(function (s) {
                  return '<option value="' + s + '"' + (o.status === s ? ' selected' : '') + '>' + s + '</option>';
                }).join('') +
              '</select>' +
              '<select class="chunky-input" style="width:auto;padding:6px 10px;" data-pay-status="' + o.id + '">' +
                payStatuses.map(function (ps) {
                  return '<option value="' + ps + '"' + (o.payment_status === ps ? ' selected' : '') + '>COD: ' + ps + '</option>';
                }).join('') +
              '</select>' +
            '</div>' +
          '</div>' +
          '<div class="order-card__items">' + itemsHtml + '</div>' +
          '<div class="order-card__foot">' +
            '<span>' + (o.notes ? '<strong>Note:</strong> ' + escapeHtml(o.notes) : 'Cash on Delivery') + (Number(o.delivery_charge) > 0 ? ' · Delivery: ' + formatINR(o.delivery_charge) : '') + '</span>' +
            '<strong class="tabular-nums" style="font-family:var(--font-display);font-size:1.2rem;">Total: ' + formatINR(o.total) + '</strong>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  /* ------------------------------------------------------------------------
     5. Customers
     ------------------------------------------------------------------------ */
  function renderCustomers() {
    var wrap = document.getElementById('admin-customers-table');
    if (state.customers.length === 0) {
      wrap.innerHTML = '<p style="margin:0;">No registered customers yet.</p>';
      return;
    }

    wrap.innerHTML =
      '<table class="admin-table">' +
        '<thead><tr><th>Customer</th><th>Phone</th><th>Role</th><th>Orders</th><th>Total Spent</th><th>Action</th></tr></thead>' +
        '<tbody>' +
        state.customers.map(function (c) {
          var cOrders = state.orders.filter(function (o) { return o.user_id === c.id; });
          var spent = cOrders.reduce(function (s, o) { return s + (o.status !== 'Cancelled' ? Number(o.total || 0) : 0); }, 0);
          return (
            '<tr>' +
              '<td><strong>' + escapeHtml(c.full_name || 'Customer') + '</strong><br><small>' + escapeHtml(c.email) + '</small></td>' +
              '<td>' + escapeHtml(c.phone || '—') + '</td>' +
              '<td><span class="badge ' + (c.role === 'admin' ? 'badge--accent' : 'badge--surface') + '">' + escapeHtml(c.role) + '</span></td>' +
              '<td class="tabular-nums">' + cOrders.length + '</td>' +
              '<td class="tabular-nums"><strong>' + formatINR(spent) + '</strong></td>' +
              '<td><button type="button" class="chunky-btn chunky-btn--sm chunky-btn--secondary" data-cust-orders="' + c.id + '">History</button></td>' +
            '</tr>'
          );
        }).join('') +
        '</tbody>' +
      '</table>';
  }

  /* ------------------------------------------------------------------------
     6. Website Content & Colours
     ------------------------------------------------------------------------ */
  function renderWebsiteContent() {
    var s = state.settings;
    if (!s) return;
    var h = s.headings_json || {};
    document.getElementById('wc-shop-name').value = s.shop_name || '';
    document.getElementById('wc-tagline').value = s.tagline || '';
    document.getElementById('wc-logo-url').value = s.logo_url || '';
    document.getElementById('wc-banner-title').value = s.banner_title || '';
    document.getElementById('wc-banner-subtitle').value = s.banner_subtitle || '';
    document.getElementById('wc-banner-url').value = s.banner_image_url || '';
    document.getElementById('wc-announcement').value = s.announcement_text || '';
    document.getElementById('wc-head-dept').value = h.departments || '';
    document.getElementById('wc-head-sports').value = h.sports || '';
    document.getElementById('wc-head-toys').value = h.toys || '';
    document.getElementById('wc-head-ess').value = h.essentials || '';
    document.getElementById('wc-phone').value = s.phone || '';
    document.getElementById('wc-email').value = s.email || '';
    document.getElementById('wc-address').value = s.address || '';
    document.getElementById('wc-hours').value = s.open_hours || '';
    document.getElementById('wc-footer').value = s.footer_text || '';
    document.getElementById('wc-color-accent').value = s.accent_color || '#ffe135';
    document.getElementById('wc-color-primary').value = s.primary_color || '#1e40af';

    document.getElementById('wc-logo-preview').innerHTML = s.logo_url
      ? '<img src="' + escapeHtml(s.logo_url) + '" class="photo-preview-thumb" alt="Logo">' : '';
    document.getElementById('wc-banner-preview').innerHTML = s.banner_image_url
      ? '<img src="' + escapeHtml(s.banner_image_url) + '" class="photo-preview-thumb" style="width:140px;height:80px;" alt="Banner">' : '';
  }

  /* ------------------------------------------------------------------------
     7. Settings (Open/Closed, Delivery Charge, Change Password)
     ------------------------------------------------------------------------ */
  function renderSettings() {
    var s = state.settings;
    if (!s) return;
    document.getElementById('set-shop-open').checked = s.is_shop_open !== false;
    document.getElementById('set-delivery-charge').value = Number(s.delivery_charge || 0);
  }

  /* ------------------------------------------------------------------------
     Init & Event Wiring
     ------------------------------------------------------------------------ */
  var eventsWired = false;
  function wireAdminEvents() {
    if (eventsWired) return;
    eventsWired = true;

    var sidebar = document.getElementById('admin-sidebar');
    var backdrop = document.getElementById('admin-backdrop');
    var pageTitle = document.getElementById('admin-page-title');

    function closeMobileNav() {
      sidebar.classList.remove('is-open');
      backdrop.classList.remove('is-open');
    }

    document.getElementById('admin-menu-toggle').addEventListener('click', function () {
      sidebar.classList.toggle('is-open');
      backdrop.classList.toggle('is-open');
    });
    backdrop.addEventListener('click', closeMobileNav);

    document.querySelectorAll('.admin-nav__btn[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tab = btn.getAttribute('data-tab');
        document.querySelectorAll('.admin-nav__btn').forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        document.querySelectorAll('.admin-section').forEach(function (sec) { sec.hidden = true; });
        document.getElementById('tab-' + tab).hidden = false;
        pageTitle.textContent = btn.querySelector('span:last-child').textContent;
        closeMobileNav();
      });
    });

    document.getElementById('admin-logout-btn').addEventListener('click', async function () { await SB.signOut(); global.location.reload(); });
    document.getElementById('settings-logout-btn').addEventListener('click', async function () { await SB.signOut(); global.location.reload(); });
    document.getElementById('admin-refresh-btn').addEventListener('click', loadAllData);

    // Products
    document.getElementById('add-product-btn').addEventListener('click', function () { openProductModal(null); });
    document.getElementById('product-modal-close').addEventListener('click', closeProductModal);
    document.getElementById('product-form').addEventListener('submit', handleProductSave);
    document.getElementById('prod-photos-preview').addEventListener('click', function (e) {
      var rm = e.target.getAttribute('data-rm-photo');
      if (rm === null) return;
      state.editingPhotos.splice(Number(rm), 1);
      renderAdminPhotoPreviews();
    });
    document.getElementById('admin-reviews-list').addEventListener('click', async function (e) {
      var btn = e.target.closest('[data-mod-review]');
      if (!btn) return;
      var rid = btn.getAttribute('data-mod-review');
      var rev = state.reviews.find(function (r) { return r.id === rid; });
      if (!rev) return;
      var res = await SB.client.from('product_reviews').update({ is_hidden: !rev.is_hidden }).eq('id', rid);
      if (res.error) showAlert('error', res.error.message);
      else { showAlert('success', rev.is_hidden ? 'Review unhidden.' : 'Review hidden.'); await loadAllData(); }
    });
    document.getElementById('product-search-input').addEventListener('input', function (e) {
      state.productSearch = e.target.value || '';
      renderProducts();
    });
    document.getElementById('product-cat-filters').addEventListener('click', function (e) {
      var pill = e.target.closest('[data-pfilter]');
      if (!pill) return;
      state.productFilter = pill.getAttribute('data-pfilter');
      renderProductFiltersAndSelect();
      renderProducts();
    });
    document.getElementById('admin-products-grid').addEventListener('click', async function (e) {
      var editBtn = e.target.closest('[data-edit-prod]');
      var toggleBtn = e.target.closest('[data-toggle-prod]');
      var delBtn = e.target.closest('[data-del-prod]');
      if (editBtn) {
        var prod = state.products.find(function (p) { return p.id === editBtn.getAttribute('data-edit-prod'); });
        if (prod) openProductModal(prod);
      } else if (toggleBtn) {
        var p2 = state.products.find(function (p) { return p.id === toggleBtn.getAttribute('data-toggle-prod'); });
        if (p2) {
          var r = await SB.client.from('products').update({ is_visible: !p2.is_visible, updated_at: new Date().toISOString() }).eq('id', p2.id);
          if (r.error) showAlert('error', r.error.message);
          else { showAlert('success', p2.name + (p2.is_visible ? ' hidden.' : ' visible.')); await loadAllData(); }
        }
      } else if (delBtn) {
        var did = delBtn.getAttribute('data-del-prod');
        if (!global.confirm('Delete this product permanently?')) return;
        var dr = await SB.client.from('products').delete().eq('id', did);
        if (dr.error) showAlert('error', dr.error.message);
        else { showAlert('success', 'Product deleted.'); await loadAllData(); }
      }
    });

    // Sections
    document.getElementById('add-section-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var inp = document.getElementById('new-section-name');
      var name = (inp.value || '').trim();
      if (!name) return;
      var id = slugify(name);
      var maxSort = state.sections.reduce(function (m, s) { return Math.max(m, s.sort_order || 0); }, 0);
      var res = await SB.client.from('sections').insert({ id: id, name: name, slug: id, sort_order: maxSort + 1, is_visible: true });
      if (res.error) { showAlert('error', res.error.message); return; }
      inp.value = '';
      showAlert('success', 'Section "' + name + '" added.');
      await loadAllData();
    });

    document.getElementById('admin-sections-list').addEventListener('click', async function (e) {
      var saveBtn = e.target.closest('[data-sec-save]');
      var upBtn = e.target.closest('[data-sec-up]');
      var downBtn = e.target.closest('[data-sec-down]');
      var togBtn = e.target.closest('[data-sec-toggle]');

      if (saveBtn) {
        var sid = saveBtn.getAttribute('data-sec-save');
        var newName = document.querySelector('[data-sec-name="' + sid + '"]').value.trim();
        if (!newName) return;
        var r = await SB.client.from('sections').update({ name: newName, updated_at: new Date().toISOString() }).eq('id', sid);
        if (r.error) showAlert('error', r.error.message);
        else { showAlert('success', 'Section renamed.'); await loadAllData(); }
      } else if (togBtn) {
        var tid = togBtn.getAttribute('data-sec-toggle');
        var sec = state.sections.find(function (s) { return s.id === tid; });
        if (sec) {
          var r2 = await SB.client.from('sections').update({ is_visible: !sec.is_visible, updated_at: new Date().toISOString() }).eq('id', tid);
          if (r2.error) showAlert('error', r2.error.message);
          else { showAlert('success', 'Section visibility updated.'); await loadAllData(); }
        }
      } else if (upBtn || downBtn) {
        var moveId = (upBtn || downBtn).getAttribute(upBtn ? 'data-sec-up' : 'data-sec-down');
        var idx = state.sections.findIndex(function (s) { return s.id === moveId; });
        var swapIdx = upBtn ? idx - 1 : idx + 1;
        if (idx >= 0 && swapIdx >= 0 && swapIdx < state.sections.length) {
          var a = state.sections[idx];
          var b = state.sections[swapIdx];
          await Promise.all([
            SB.client.from('sections').update({ sort_order: b.sort_order }).eq('id', a.id),
            SB.client.from('sections').update({ sort_order: a.sort_order }).eq('id', b.id)
          ]);
          showAlert('success', 'Section order updated.');
          await loadAllData();
        }
      }
    });

    // Orders
    document.getElementById('order-status-filters').addEventListener('click', function (e) {
      var pill = e.target.closest('[data-ostatus]');
      if (!pill) return;
      document.querySelectorAll('#order-status-filters .filter-pill').forEach(function (p) { p.classList.remove('is-active'); });
      pill.classList.add('is-active');
      state.orderStatusFilter = pill.getAttribute('data-ostatus');
      renderOrders();
    });
    document.getElementById('order-search-input').addEventListener('input', function (e) {
      state.orderSearch = e.target.value || '';
      renderOrders();
    });
    document.getElementById('admin-orders-list').addEventListener('change', async function (e) {
      var oid = e.target.getAttribute('data-order-status');
      var pid = e.target.getAttribute('data-pay-status');
      if (oid) {
        var r = await SB.client.from('orders').update({ status: e.target.value, updated_at: new Date().toISOString() }).eq('id', oid);
        if (r.error) showAlert('error', r.error.message);
        else { showAlert('success', 'Order status updated.'); await loadAllData(); }
      } else if (pid) {
        var r2 = await SB.client.from('orders').update({ payment_status: e.target.value, updated_at: new Date().toISOString() }).eq('id', pid);
        if (r2.error) showAlert('error', r2.error.message);
        else { showAlert('success', 'Payment status updated.'); await loadAllData(); }
      }
    });

    // Customers
    document.getElementById('admin-customers-table').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-cust-orders]');
      if (!btn) return;
      var uid = btn.getAttribute('data-cust-orders');
      var cust = state.customers.find(function (c) { return c.id === uid; });
      var cOrders = state.orders.filter(function (o) { return o.user_id === uid; });
      document.getElementById('cust-modal-title').textContent = (cust ? cust.email : 'Customer') + ' — Orders';
      document.getElementById('cust-modal-body').innerHTML = cOrders.length === 0
        ? '<p style="margin:0;">No orders yet.</p>'
        : cOrders.map(function (o) {
            return '<div class="order-card__item"><div><strong>' + escapeHtml(o.order_number) + '</strong> · ' + escapeHtml(o.status) + '<br><small>' + new Date(o.created_at).toLocaleString('en-IN') + '</small></div><strong class="tabular-nums">' + formatINR(o.total) + '</strong></div>';
          }).join('');
      var m = document.getElementById('cust-orders-modal');
      m.classList.add('is-open');
      m.setAttribute('aria-hidden', 'false');
    });
    document.getElementById('cust-modal-close').addEventListener('click', function () {
      var m = document.getElementById('cust-orders-modal');
      m.classList.remove('is-open');
      m.setAttribute('aria-hidden', 'true');
    });

    // Website Content
    document.getElementById('content-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var btn = document.getElementById('content-save-btn');
      btn.disabled = true;
      btn.textContent = 'Saving...';
      try {
        var logoUrl = document.getElementById('wc-logo-url').value;
        var logoFile = document.getElementById('wc-logo-file').files;
        if (logoFile && logoFile.length > 0) logoUrl = (await uploadFilesToBucket('shop-assets', logoFile))[0] || logoUrl;

        var bannerUrl = document.getElementById('wc-banner-url').value;
        var bannerFile = document.getElementById('wc-banner-file').files;
        if (bannerFile && bannerFile.length > 0) bannerUrl = (await uploadFilesToBucket('shop-assets', bannerFile))[0] || bannerUrl;

        var payload = {
          shop_name: document.getElementById('wc-shop-name').value.trim(),
          tagline: document.getElementById('wc-tagline').value.trim(),
          logo_url: logoUrl,
          banner_title: document.getElementById('wc-banner-title').value.trim(),
          banner_subtitle: document.getElementById('wc-banner-subtitle').value.trim(),
          banner_image_url: bannerUrl,
          announcement_text: document.getElementById('wc-announcement').value.trim(),
          headings_json: {
            departments: document.getElementById('wc-head-dept').value.trim(),
            sports: document.getElementById('wc-head-sports').value.trim(),
            toys: document.getElementById('wc-head-toys').value.trim(),
            essentials: document.getElementById('wc-head-ess').value.trim()
          },
          phone: document.getElementById('wc-phone').value.trim(),
          email: document.getElementById('wc-email').value.trim(),
          address: document.getElementById('wc-address').value.trim(),
          open_hours: document.getElementById('wc-hours').value.trim(),
          footer_text: document.getElementById('wc-footer').value.trim(),
          accent_color: document.getElementById('wc-color-accent').value,
          primary_color: document.getElementById('wc-color-primary').value,
          updated_at: new Date().toISOString()
        };

        var res = await SB.client.from('shop_settings').update(payload).eq('id', 1);
        if (res.error) throw res.error;
        showAlert('success', 'Website content & colours updated live!');
        await loadAllData();
      } catch (err) {
        showAlert('error', err.message || 'Could not save website content.');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Save Website Content';
      }
    });

    // Store Settings
    document.getElementById('settings-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var btn = document.getElementById('settings-save-btn');
      btn.disabled = true;
      var res = await SB.client.from('shop_settings').update({
        is_shop_open: document.getElementById('set-shop-open').checked,
        delivery_charge: Number(document.getElementById('set-delivery-charge').value || 0),
        updated_at: new Date().toISOString()
      }).eq('id', 1);
      btn.disabled = false;
      if (res.error) showAlert('error', res.error.message);
      else { showAlert('success', 'Store settings updated.'); await loadAllData(); }
    });

    // Change Password
    document.getElementById('change-password-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var p1 = document.getElementById('cp-new').value || '';
      var p2 = document.getElementById('cp-confirm').value || '';
      if (p1.length < 6) { showAlert('error', 'New password must be at least 6 characters.'); return; }
      if (p1 !== p2) { showAlert('error', 'Passwords do not match.'); return; }
      var btn = document.getElementById('cp-save-btn');
      btn.disabled = true;
      var res = await SB.client.auth.updateUser({ password: p1 });
      btn.disabled = false;
      if (res.error) showAlert('error', res.error.message);
      else {
        document.getElementById('cp-new').value = '';
        document.getElementById('cp-confirm').value = '';
        showAlert('success', 'Admin password updated.');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async function () {
    var ok = await initGate();
    if (!ok) return;
    await loadAllData();
    wireAdminEvents();
  });
})(window);
