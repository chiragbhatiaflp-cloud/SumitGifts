/* ==========================================================================
   Sumit Gifts — Admin Portal Logic (Dashboard, Products, Orders, Customers, Settings)
   ========================================================================== */

(function (global) {
  'use strict';

  var SB = global.SUMIT_SUPABASE;
  var state = {
    products: [],
    orders: [],
    customers: [],
    settings: null,
    productCatFilter: 'ALL',
    orderStatusFilter: 'ALL',
    orderSearch: '',
    editingPhotos: []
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
    setTimeout(function () {
      el.className = 'auth-alert';
    }, 4500);
  }

  function slugify(text) {
    return String(text || 'item')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') + '-' + Date.now().toString().slice(-4);
  }

  /* ------------------------------------------------------------------------
     Admin Gate (Auth + Role Check; RLS enforces on server too)
     ------------------------------------------------------------------------ */
  async function verifyAdminAccess() {
    var gate = document.getElementById('admin-gate');
    var gateMsg = document.getElementById('admin-gate-msg');
    var gateLink = document.getElementById('admin-gate-link');
    var shell = document.getElementById('admin-shell');

    if (!SB || !SB.isConfigured || !SB.client) {
      gateMsg.textContent = 'Supabase is not configured yet. Add your Project URL and Anon Key in js/supabase-config.js.';
      gateLink.hidden = false;
      return false;
    }

    var user = await SB.getUser();
    if (!user) {
      global.location.href = '../admin-login.html';
      return false;
    }

    var profile = await SB.getProfile();
    if (!profile || profile.role !== 'admin') {
      gateMsg.textContent = 'Access denied. Only administrator accounts can open /admin.';
      gateLink.textContent = 'Return to Storefront';
      gateLink.href = '../index.html';
      gateLink.hidden = false;
      return false;
    }

    document.getElementById('admin-email-badge').textContent = profile.email;
    gate.hidden = true;
    shell.hidden = false;
    return true;
  }

  /* ------------------------------------------------------------------------
     Data Loading
     ------------------------------------------------------------------------ */
  async function loadAllData() {
    var [pRes, oRes, cRes, sRes] = await Promise.all([
      SB.client.from('products').select('*').order('created_at', { ascending: false }),
      SB.client.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }),
      SB.client.from('profiles').select('*').order('created_at', { ascending: false }),
      SB.client.from('shop_settings').select('*').eq('id', 1).single()
    ]);

    if (pRes.error) showAlert('error', pRes.error.message);
    if (oRes.error) showAlert('error', oRes.error.message);

    state.products = pRes.data || [];
    state.orders = oRes.data || [];
    state.customers = cRes.data || [];
    state.settings = sRes.data || null;

    renderDashboard();
    renderProducts();
    renderOrders();
    renderCustomers();
    renderSettings();
  }

  /* ------------------------------------------------------------------------
     1. Dashboard
     ------------------------------------------------------------------------ */
  function renderDashboard() {
    var orders = state.orders;
    var pending = orders.filter(function (o) { return o.status === 'New' || o.status === 'Packed'; });
    var sales = orders
      .filter(function (o) { return o.status !== 'Cancelled'; })
      .reduce(function (sum, o) { return sum + Number(o.total || 0); }, 0);
    var lowStock = state.products.filter(function (p) { return Number(p.stock) <= 5; });

    document.getElementById('stat-total-orders').textContent = String(orders.length);
    document.getElementById('stat-pending-orders').textContent = String(pending.length);
    document.getElementById('stat-total-sales').textContent = formatINR(sales);
    document.getElementById('stat-low-stock').textContent = String(lowStock.length);

    var lowEl = document.getElementById('dash-low-stock-list');
    if (lowStock.length === 0) {
      lowEl.innerHTML = '<p style="margin:0;color:var(--color-on-surface-variant);">All products have healthy stock levels.</p>';
    } else {
      lowEl.innerHTML = lowStock.map(function (p) {
        return (
          '<div class="order-card__item">' +
            '<span><strong>' + escapeHtml(p.name) + '</strong> (' + escapeHtml(p.category) + ')</span>' +
            '<span class="badge badge--terracotta">Stock: ' + p.stock + '</span>' +
          '</div>'
        );
      }).join('');
    }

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
          var cls = o.status === 'New' ? ' class="order-row--new"' : '';
          return (
            '<tr' + cls + '>' +
              '<td><strong>' + escapeHtml(o.order_number) + '</strong></td>' +
              '<td>' + escapeHtml(o.customer_name) + '<br><small>' + escapeHtml(o.customer_phone) + '</small></td>' +
              '<td class="tabular-nums"><strong>' + formatINR(o.total) + '</strong></td>' +
              '<td><span class="badge ' + (o.status === 'New' ? 'badge--accent' : 'badge--surface') + '">' + escapeHtml(o.status) + '</span></td>' +
              '<td>' + new Date(o.created_at).toLocaleDateString('en-IN') + '</td>' +
            '</tr>'
          );
        }).join('') +
        '</tbody>' +
      '</table>';
  }

  /* ------------------------------------------------------------------------
     2. Products CRUD + Storage Upload
     ------------------------------------------------------------------------ */
  function renderProducts() {
    var grid = document.getElementById('admin-products-grid');
    var list = state.products.filter(function (p) {
      if (p.category === 'Custom Printing') return false;
      if (state.productCatFilter === 'ALL') return true;
      return p.category === state.productCatFilter;
    });

    if (list.length === 0) {
      grid.innerHTML = '<p style="margin:0;">No products found in this category.</p>';
      return;
    }

    grid.innerHTML = list.map(function (p) {
      var img = (Array.isArray(p.photos) && p.photos[0]) || '../assets/art/toys-box.jpg';
      if (img.indexOf('http') !== 0 && img.indexOf('../') !== 0) img = '../' + img;
      return (
        '<article class="admin-product-card">' +
          '<img class="admin-product-card__img" src="' + escapeHtml(img) + '" alt="' + escapeHtml(p.name) + '">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
            '<span class="badge badge--blue">' + escapeHtml(p.category) + '</span>' +
            '<span class="badge ' + (p.is_visible ? 'badge--green-solid' : 'badge--terracotta') + '">' + (p.is_visible ? 'Visible' : 'Hidden') + '</span>' +
          '</div>' +
          '<h3 style="margin:0;font-family:var(--font-display);font-size:1.1rem;">' + escapeHtml(p.name) + '</h3>' +
          '<div style="display:flex;justify-content:space-between;font-weight:800;" class="tabular-nums">' +
            '<span>' + formatINR(p.price) + (p.discount_percent > 0 ? ' (-' + p.discount_percent + '%)' : '') + '</span>' +
            '<span>Stock: ' + p.stock + '</span>' +
          '</div>' +
          '<div style="display:flex;gap:8px;margin-top:auto;">' +
            '<button type="button" class="chunky-btn chunky-btn--sm chunky-btn--secondary" data-edit-prod="' + escapeHtml(p.id) + '" style="flex:1;justify-content:center;">Edit</button>' +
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
    document.getElementById('prod-category').value = product ? product.category : 'Toys';
    document.getElementById('prod-price').value = product ? product.price : '';
    document.getElementById('prod-discount').value = product ? (product.discount_percent || 0) : 0;
    document.getElementById('prod-stock').value = product ? product.stock : 10;
    document.getElementById('prod-unit').value = product ? (product.unit_label || '') : '';
    document.getElementById('prod-desc').value = product ? (product.description || '') : '';
    document.getElementById('prod-visible').checked = product ? Boolean(product.is_visible) : true;
    document.getElementById('prod-photos').value = '';

    state.editingPhotos = (product && Array.isArray(product.photos)) ? product.photos.slice() : [];
    renderPhotoPreviews();

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeProductModal() {
    var modal = document.getElementById('product-modal');
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }

  function renderPhotoPreviews() {
    var wrap = document.getElementById('prod-photos-preview');
    wrap.innerHTML = state.editingPhotos.map(function (url) {
      var src = (url.indexOf('http') === 0 || url.indexOf('../') === 0) ? url : '../' + url;
      return '<img src="' + escapeHtml(src) + '" class="photo-preview-thumb" alt="Product photo">';
    }).join('');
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
      var category = document.getElementById('prod-category').value;
      var price = Number(document.getElementById('prod-price').value || 0);
      var discount = Number(document.getElementById('prod-discount').value || 0);
      var stock = Number(document.getElementById('prod-stock').value || 0);
      var unit = document.getElementById('prod-unit').value.trim();
      var desc = document.getElementById('prod-desc').value.trim();
      var visible = document.getElementById('prod-visible').checked;
      var fileInput = document.getElementById('prod-photos');

      var photos = state.editingPhotos.slice();
      if (fileInput.files && fileInput.files.length > 0) {
        var uploaded = await uploadFilesToBucket('product-images', fileInput.files);
        photos = uploaded.concat(photos);
      }

      var payload = {
        id: id || slugify(name),
        name: name,
        category: category,
        sub_badge: category.toUpperCase(),
        price: price,
        discount_percent: discount,
        stock: stock,
        unit_label: unit,
        description: desc,
        is_visible: visible,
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

  async function deleteProduct(id) {
    if (!global.confirm('Delete this product permanently?')) return;
    var res = await SB.client.from('products').delete().eq('id', id);
    if (res.error) {
      showAlert('error', res.error.message || 'Could not delete product (it may be linked to past orders; hide it instead).');
      return;
    }
    showAlert('success', 'Product deleted.');
    await loadAllData();
  }

  /* ------------------------------------------------------------------------
     3. Orders Management (Search, Filters, Highlight New)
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

    var statuses = ['New', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
    var payStatuses = ['Pending', 'Paid', 'Refunded'];

    listEl.innerHTML = filtered.map(function (o) {
      var isNew = o.status === 'New';
      var dateStr = new Date(o.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
      var itemsHtml = (o.order_items || []).map(function (it) {
        return (
          '<div class="order-card__item">' +
            '<span><strong>' + escapeHtml(it.product_name) + '</strong> × ' + it.quantity +
              (it.custom_note ? ' <small>(' + escapeHtml(it.custom_note) + ')</small>' : '') +
            '</span>' +
            '<span class="tabular-nums">' + formatINR(it.line_total) + '</span>' +
          '</div>'
        );
      }).join('');

      return (
        '<article class="order-card ' + (isNew ? 'order-card-admin--new' : '') + '">' +
          '<div class="order-card__head">' +
            '<div>' +
              '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<strong style="font-family:var(--font-display);font-size:1.15rem;">' + escapeHtml(o.order_number) + '</strong>' +
                (isNew ? '<span class="badge badge--accent">NEW ORDER</span>' : '') +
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
            '<span>' + (o.notes ? '<strong>Note:</strong> ' + escapeHtml(o.notes) : 'Cash on Delivery') + '</span>' +
            '<strong class="tabular-nums" style="font-family:var(--font-display);font-size:1.2rem;">Total: ' + formatINR(o.total) + '</strong>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  /* ------------------------------------------------------------------------
     4. Customers & Order History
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

  function openCustomerOrders(userId) {
    var modal = document.getElementById('cust-orders-modal');
    var body = document.getElementById('cust-modal-body');
    var cust = state.customers.find(function (c) { return c.id === userId; });
    var cOrders = state.orders.filter(function (o) { return o.user_id === userId; });

    document.getElementById('cust-modal-title').textContent = (cust ? cust.email : 'Customer') + ' — Orders';
    if (cOrders.length === 0) {
      body.innerHTML = '<p style="margin:0;">This customer has not placed any orders yet.</p>';
    } else {
      body.innerHTML = cOrders.map(function (o) {
        return (
          '<div class="order-card__item">' +
            '<div><strong>' + escapeHtml(o.order_number) + '</strong> · ' + escapeHtml(o.status) + '<br><small>' + new Date(o.created_at).toLocaleString('en-IN') + '</small></div>' +
            '<strong class="tabular-nums">' + formatINR(o.total) + '</strong>' +
          '</div>'
        );
      }).join('');
    }
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  }

  /* ------------------------------------------------------------------------
     5. Settings
     ------------------------------------------------------------------------ */
  function renderSettings() {
    var s = state.settings;
    if (!s) return;
    document.getElementById('set-shop-name').value = s.shop_name || '';
    document.getElementById('set-phone').value = s.phone || '';
    document.getElementById('set-address').value = s.address || '';
    document.getElementById('set-announcement').value = s.announcement_text || '';
    document.getElementById('set-hours').value = s.open_hours || '';
    document.getElementById('set-banner-title').value = s.banner_title || '';
    document.getElementById('set-banner-subtitle').value = s.banner_subtitle || '';
    document.getElementById('set-banner-url').value = s.banner_image_url || '';

    var prev = document.getElementById('set-banner-preview');
    prev.innerHTML = s.banner_image_url
      ? '<img src="' + escapeHtml(s.banner_image_url) + '" class="photo-preview-thumb" style="width:140px;height:80px;" alt="Banner">'
      : '';
  }

  async function handleSettingsSave(e) {
    e.preventDefault();
    var btn = document.getElementById('settings-save-btn');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
      var bannerUrl = document.getElementById('set-banner-url').value;
      var fileInput = document.getElementById('set-banner-file');
      if (fileInput.files && fileInput.files.length > 0) {
        var uploaded = await uploadFilesToBucket('shop-assets', fileInput.files);
        if (uploaded[0]) bannerUrl = uploaded[0];
      }

      var payload = {
        shop_name: document.getElementById('set-shop-name').value.trim(),
        phone: document.getElementById('set-phone').value.trim(),
        address: document.getElementById('set-address').value.trim(),
        announcement_text: document.getElementById('set-announcement').value.trim(),
        open_hours: document.getElementById('set-hours').value.trim(),
        banner_title: document.getElementById('set-banner-title').value.trim(),
        banner_subtitle: document.getElementById('set-banner-subtitle').value.trim(),
        banner_image_url: bannerUrl,
        updated_at: new Date().toISOString()
      };

      var res = await SB.client.from('shop_settings').update(payload).eq('id', 1);
      if (res.error) throw res.error;
      showAlert('success', 'Shop settings & homepage banner updated.');
      await loadAllData();
    } catch (err) {
      showAlert('error', err.message || 'Could not update settings.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save Settings';
    }
  }

  /* ------------------------------------------------------------------------
     Init & Event Wiring
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', async function () {
    var ok = await verifyAdminAccess();
    if (!ok) return;

    await loadAllData();

    // Sidebar navigation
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

    // Logout & Refresh
    document.getElementById('admin-logout-btn').addEventListener('click', function () { SB.signOut('../admin-login.html'); });
    document.getElementById('settings-logout-btn').addEventListener('click', function () { SB.signOut('../admin-login.html'); });
    document.getElementById('admin-refresh-btn').addEventListener('click', loadAllData);

    // Product Events
    document.getElementById('add-product-btn').addEventListener('click', function () { openProductModal(null); });
    document.getElementById('product-modal-close').addEventListener('click', closeProductModal);
    document.getElementById('product-form').addEventListener('submit', handleProductSave);

    document.getElementById('product-cat-filters').addEventListener('click', function (e) {
      var pill = e.target.closest('[data-pcat]');
      if (!pill) return;
      document.querySelectorAll('#product-cat-filters .filter-pill').forEach(function (p) { p.classList.remove('is-active'); });
      pill.classList.add('is-active');
      state.productCatFilter = pill.getAttribute('data-pcat');
      renderProducts();
    });

    document.getElementById('admin-products-grid').addEventListener('click', function (e) {
      var editBtn = e.target.closest('[data-edit-prod]');
      var delBtn = e.target.closest('[data-del-prod]');
      if (editBtn) {
        var prod = state.products.find(function (p) { return p.id === editBtn.getAttribute('data-edit-prod'); });
        if (prod) openProductModal(prod);
      } else if (delBtn) {
        deleteProduct(delBtn.getAttribute('data-del-prod'));
      }
    });

    // Order Events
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
        var res = await SB.client.from('orders').update({ status: e.target.value, updated_at: new Date().toISOString() }).eq('id', oid);
        if (res.error) showAlert('error', res.error.message);
        else { showAlert('success', 'Order status updated.'); await loadAllData(); }
      } else if (pid) {
        var res2 = await SB.client.from('orders').update({ payment_status: e.target.value, updated_at: new Date().toISOString() }).eq('id', pid);
        if (res2.error) showAlert('error', res2.error.message);
        else { showAlert('success', 'Payment status updated.'); await loadAllData(); }
      }
    });

    // Customer Order History Modal
    document.getElementById('admin-customers-table').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-cust-orders]');
      if (btn) openCustomerOrders(btn.getAttribute('data-cust-orders'));
    });
    document.getElementById('cust-modal-close').addEventListener('click', function () {
      var m = document.getElementById('cust-orders-modal');
      m.classList.remove('is-open');
      m.setAttribute('aria-hidden', 'true');
    });

    // Settings Form
    document.getElementById('settings-form').addEventListener('submit', handleSettingsSave);
  });
})(window);
