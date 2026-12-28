/* ==========================================================================
   Sumit Gifts — Dedicated Bag & Server-Verified COD Checkout Page (/bag)
   ========================================================================== */

(function (global) {
  'use strict';

  var SB = global.SUMIT_SUPABASE;
  var DATA = global.SUMIT_DATA;
  var CART_KEY = 'sumit_gifts_cart_v1';

  var cart = [];
  var productsMap = {};
  var deliveryCharge = 0;
  var isShopOpen = true;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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

  function loadCart() {
    try {
      var raw = global.localStorage.getItem(CART_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(function (i) { return i && i.qty > 0; }) : [];
    } catch (e) { return []; }
  }

  function saveCart() {
    try { global.localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
  }

  function showAlert(type, msg) {
    var el = document.getElementById('bag-alert');
    if (!el) return;
    el.className = 'auth-alert is-visible auth-alert--' + type;
    el.textContent = msg;
  }

  function render() {
    var listEl = document.getElementById('bag-items');
    var countEl = document.getElementById('bag-count-label');
    var totalEl = document.getElementById('bag-total');
    var submitBtn = document.getElementById('bag-submit-btn');

    var totalQty = cart.reduce(function (s, i) { return s + i.qty; }, 0);
    countEl.textContent = totalQty + (totalQty === 1 ? ' Item' : ' Items');

    var subtotal = 0;
    if (cart.length === 0) {
      listEl.innerHTML =
        '<div class="chunky-frame" style="padding:36px;text-align:center;">' +
          '<p style="margin:0;font-family:var(--font-display);font-size:1.3rem;">Your bag is empty</p>' +
          '<p style="margin:8px 0 16px;color:var(--color-on-surface-variant);">Add products from any section to check out.</p>' +
          '<a href="../index.html" class="chunky-btn chunky-btn--primary">Browse Storefront</a>' +
        '</div>';
      totalEl.textContent = formatINR(0);
      submitBtn.disabled = true;
      return;
    }

    submitBtn.disabled = !isShopOpen;

    listEl.innerHTML = cart.map(function (item) {
      var p = productsMap[item.id] || (DATA && DATA.PRODUCTS[item.id]);
      var name = p ? p.name : item.id;
      var unitPrice = p ? (p.effectivePrice || p.price || 0) : 0;
      var thumb = p ? resolveAsset(p.thumb || (p.photos && p.photos[0])) : '../assets/art/toys-box.jpg';
      subtotal += unitPrice * item.qty;

      return (
        '<article class="bag-item-card">' +
          '<a href="../product/?id=' + encodeURIComponent(item.id) + '">' +
            '<img src="' + escapeHtml(thumb) + '" alt="' + escapeHtml(name) + '">' +
          '</a>' +
          '<div>' +
            '<a href="../product/?id=' + encodeURIComponent(item.id) + '" style="font-family:var(--font-display);font-size:1.1rem;text-decoration:none;color:inherit;">' + escapeHtml(name) + '</a>' +
            '<div style="font-weight:800;margin-top:4px;" class="tabular-nums">' + formatINR(unitPrice) + ' × ' + item.qty + ' = ' + formatINR(unitPrice * item.qty) + '</div>' +
            (item.customNote ? '<div style="font-size:0.82rem;color:var(--color-primary);margin-top:2px;">Note: ' + escapeHtml(item.customNote) + '</div>' : '') +
            (item.designUrl ? '<div style="margin-top:4px;"><a href="' + escapeHtml(item.designUrl) + '" target="_blank" rel="noopener" class="badge badge--accent">Design Attached ↗</a></div>' : '') +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<div class="qty-stepper">' +
              '<button type="button" data-bag-dec="' + escapeHtml(item.key) + '">-</button>' +
              '<span>' + item.qty + '</span>' +
              '<button type="button" data-bag-inc="' + escapeHtml(item.key) + '">+</button>' +
            '</div>' +
            '<button type="button" class="chunky-btn chunky-btn--sm chunky-btn--ink" data-bag-del="' + escapeHtml(item.key) + '">Remove</button>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    totalEl.textContent = formatINR(subtotal + deliveryCharge);
  }

  document.addEventListener('DOMContentLoaded', async function () {
    cart = loadCart();

    if (SB && SB.isConfigured && SB.client) {
      var [pRes, sRes, profile] = await Promise.all([
        SB.client.from('products').select('*').eq('is_visible', true),
        SB.client.from('shop_settings').select('*').eq('id', 1).single(),
        SB.getProfile()
      ]);

      if (pRes.data) {
        pRes.data.forEach(function (p) {
          p.effectivePrice = effectivePrice(p);
          productsMap[p.id] = p;
        });
      }
      if (sRes.data) {
        deliveryCharge = Number(sRes.data.delivery_charge || 0);
        isShopOpen = sRes.data.is_shop_open !== false;
        if (!isShopOpen) {
          showAlert('error', 'The shop is currently closed for online orders.');
        } else if (deliveryCharge > 0) {
          document.getElementById('bag-delivery-note').textContent =
            'Includes ' + formatINR(deliveryCharge) + ' delivery charge. Prices and stock verified on server.';
        }
      }
      if (profile) {
        if (profile.full_name) document.getElementById('bag-name').value = profile.full_name;
        if (profile.phone) document.getElementById('bag-phone').value = profile.phone;
      }
    }

    render();

    document.getElementById('bag-items').addEventListener('click', function (e) {
      var dec = e.target.getAttribute('data-bag-dec');
      var inc = e.target.getAttribute('data-bag-inc');
      var del = e.target.getAttribute('data-bag-del');
      if (dec) {
        var i1 = cart.findIndex(function (i) { return i.key === dec; });
        if (i1 !== -1) {
          cart[i1].qty -= 1;
          if (cart[i1].qty <= 0) cart.splice(i1, 1);
          saveCart();
          render();
        }
      } else if (inc) {
        var i2 = cart.findIndex(function (i) { return i.key === inc; });
        if (i2 !== -1) {
          cart[i2].qty += 1;
          saveCart();
          render();
        }
      } else if (del) {
        cart = cart.filter(function (i) { return i.key !== del; });
        saveCart();
        render();
      }
    });

    document.getElementById('bag-checkout-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      if (cart.length === 0) return;

      var user = await SB.getUser();
      if (!user) {
        showAlert('info', 'Please log in to place your Cash on Delivery order.');
        setTimeout(function () { global.location.href = '../login.html?next=bag/'; }, 900);
        return;
      }

      var name = document.getElementById('bag-name').value.trim();
      var phone = document.getElementById('bag-phone').value.trim();
      var address = document.getElementById('bag-address').value.trim();
      var notes = document.getElementById('bag-notes').value.trim();

      if (name.length < 2) { showAlert('error', 'Please enter your full name.'); return; }
      if (phone.length < 8) { showAlert('error', 'Please enter a valid phone number.'); return; }
      if (address.length < 5) { showAlert('error', 'Please enter your delivery address.'); return; }

      var btn = document.getElementById('bag-submit-btn');
      btn.disabled = true;

      try {
        var itemsPayload = cart.map(function (i) {
          return {
            product_id: i.id,
            quantity: i.qty,
            custom_note: i.customNote || '',
            design_url: i.designUrl || ''
          };
        });

        var res = await SB.client.rpc('create_cod_order', {
          p_customer_name: name,
          p_phone: phone,
          p_address: address,
          p_items: itemsPayload,
          p_notes: notes
        });

        if (res.error) throw res.error;
        var data = res.data || {};
        cart = [];
        saveCart();
        render();
        showAlert('success', 'Order ' + (data.order_number || '') + ' placed (Total: ' + formatINR(data.total) + ')! View it in My Orders.');
      } catch (err) {
        showAlert('error', err.message || 'Could not place order.');
      } finally {
        btn.disabled = false;
      }
    });
  });
})(window);
