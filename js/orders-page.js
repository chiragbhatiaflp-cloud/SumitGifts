/* ==========================================================================
   Sumit Gifts — Customer Orders Page (RLS-enforced: own orders only)
   ========================================================================== */

(function (global) {
  'use strict';

  var SB = global.SUMIT_SUPABASE;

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

  function statusBadgeClass(status) {
    if (status === 'New') return 'badge--accent';
    if (status === 'Delivered') return 'badge--green-solid';
    if (status === 'Cancelled') return 'badge--terracotta';
    return 'badge--blue';
  }

  document.addEventListener('DOMContentLoaded', async function () {
    var listEl = document.getElementById('orders-list');
    var alertEl = document.getElementById('orders-alert');
    var emailEl = document.getElementById('orders-user-email');
    var logoutBtn = document.getElementById('orders-logout-btn');

    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        SB.signOut('login.html');
      });
    }

    if (!SB || !SB.isConfigured || !SB.client) {
      alertEl.className = 'auth-alert is-visible auth-alert--error';
      alertEl.textContent = 'Supabase is not configured yet. Add your URL and Anon Key in js/supabase-config.js.';
      listEl.innerHTML = '';
      return;
    }

    var user = await SB.getUser();
    if (!user) {
      global.location.href = 'login.html?next=orders.html';
      return;
    }

    if (emailEl) emailEl.textContent = user.email;

    var res = await SB.client
      .from('orders')
      .select('*, order_items(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (res.error) {
      alertEl.className = 'auth-alert is-visible auth-alert--error';
      alertEl.textContent = res.error.message || 'Could not load orders.';
      listEl.innerHTML = '';
      return;
    }

    var orders = res.data || [];
    if (orders.length === 0) {
      listEl.innerHTML =
        '<div class="order-card" style="text-align:center;padding:40px 20px;">' +
          '<p style="margin:0;font-family:var(--font-display);font-size:1.3rem;">No Orders Yet</p>' +
          '<p style="margin:6px 0 14px;color:var(--color-on-surface-variant);">Add toys, sports gear, or essentials to your bag and place a Cash on Delivery order.</p>' +
          '<a href="index.html" class="chunky-btn chunky-btn--primary" style="width:fit-content;margin:0 auto;">Browse Storefront</a>' +
        '</div>';
      return;
    }

    listEl.innerHTML = orders.map(function (o) {
      var dateStr = new Date(o.created_at).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short'
      });
      var itemsHtml = (o.order_items || []).map(function (it) {
        return (
          '<div class="order-card__item">' +
            '<div>' +
              '<strong>' + escapeHtml(it.product_name) + '</strong> × ' + it.quantity +
              (it.custom_note ? '<div style="font-size:0.78rem;color:var(--color-primary);">Note: ' + escapeHtml(it.custom_note) + '</div>' : '') +
            '</div>' +
            '<span class="tabular-nums" style="font-weight:800;">' + formatINR(it.line_total) + '</span>' +
          '</div>'
        );
      }).join('');

      return (
        '<article class="order-card">' +
          '<div class="order-card__head">' +
            '<div>' +
              '<span class="stock-label">ORDER #' + escapeHtml(o.order_number) + '</span>' +
              '<div style="font-size:0.86rem;color:var(--color-on-surface-variant);margin-top:2px;">' + escapeHtml(dateStr) + '</div>' +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<span class="badge ' + statusBadgeClass(o.status) + '">' + escapeHtml(o.status) + '</span>' +
              '<span class="badge badge--surface">COD · ' + escapeHtml(o.payment_status) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="order-card__items">' + itemsHtml + '</div>' +
          '<div class="order-card__foot">' +
            '<div style="font-size:0.88rem;color:var(--color-on-surface-variant);">' +
              '<strong>Deliver to:</strong> ' + escapeHtml(o.customer_name) + ' (' + escapeHtml(o.customer_phone) + ') · ' + escapeHtml(o.shipping_address) +
            '</div>' +
            '<div style="font-family:var(--font-display);font-size:1.25rem;" class="tabular-nums">' +
              'Total: ' + formatINR(o.total) +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  });
})(window);
