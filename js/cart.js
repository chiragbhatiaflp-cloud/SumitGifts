/* ==========================================================================
   Sumit Gifts — Shopping Bag Drawer, LocalStorage Persistence & Fly-to-Bag
   ========================================================================== */

(function (global) {
  'use strict';

  var STORAGE_KEY = 'sumit_gifts_cart_v1';
  var DATA = global.SUMIT_DATA;

  var els = {};
  var cart = [];
  var toastTimer = null;

  function loadCart() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return DATA.DEFAULT_CART.map(function (i) { return Object.assign({}, i); });
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(function (i) {
          return i && DATA.PRODUCTS[i.id] && i.qty > 0;
        });
      }
    } catch (e) {
      // ignore storage errors
    }
    return DATA.DEFAULT_CART.map(function (i) { return Object.assign({}, i); });
  }

  function saveCart() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch (e) {
      // ignore storage quota errors
    }
  }

  function totalCount() {
    return cart.reduce(function (sum, item) { return sum + item.qty; }, 0);
  }

  function subtotal() {
    return cart.reduce(function (sum, item) {
      var p = DATA.PRODUCTS[item.id];
      return sum + (p ? p.price * item.qty : 0);
    }, 0);
  }

  function showToast(message) {
    if (!els.toast || !els.toastMsg) return;
    els.toastMsg.textContent = message;
    els.toast.classList.add('is-open');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.classList.remove('is-open');
    }, 2600);
  }

  function bounceBadge() {
    if (!els.badge) return;
    els.badge.classList.remove('is-bouncing');
    void els.badge.offsetWidth;
    els.badge.classList.add('is-bouncing');
  }

  function flyToBag(sourceEl, iconName) {
    if (!sourceEl || !els.cartBtn) return;
    var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      bounceBadge();
      return;
    }

    var start = sourceEl.getBoundingClientRect();
    var end = els.cartBtn.getBoundingClientRect();
    var clone = document.createElement('div');
    clone.className = 'fly-clone';
    clone.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">' + (iconName || 'shopping_bag') + '</span>';
    clone.style.left = (start.left + start.width / 2 - 20) + 'px';
    clone.style.top = (start.top + start.height / 2 - 20) + 'px';
    document.body.appendChild(clone);

    var dx = (end.left + end.width / 2) - (start.left + start.width / 2);
    var dy = (end.top + end.height / 2) - (start.top + start.height / 2);

    if (global.gsap) {
      global.gsap.to(clone, {
        duration: 0.68,
        x: dx,
        y: dy,
        scale: 0.45,
        rotation: 24,
        ease: 'power3.inOut',
        onComplete: function () {
          clone.remove();
          bounceBadge();
        }
      });
      global.gsap.to(clone, {
        duration: 0.34,
        y: dy * 0.35 - 70,
        ease: 'power2.out',
        overwrite: false
      });
    } else {
      clone.style.transition = 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.55s ease';
      requestAnimationFrame(function () {
        clone.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(0.45)';
        clone.style.opacity = '0.2';
      });
      setTimeout(function () {
        clone.remove();
        bounceBadge();
      }, 580);
    }
  }

  function render() {
    var count = totalCount();
    if (els.badge) els.badge.textContent = String(count);
    if (els.drawerCount) {
      els.drawerCount.textContent = count + (count === 1 ? ' Item' : ' Items');
    }
    if (els.subtotal) {
      els.subtotal.textContent = DATA.formatINR(subtotal());
    }
    if (els.checkoutBtn) {
      els.checkoutBtn.disabled = count === 0;
    }
    if (els.clearBtn) {
      els.clearBtn.disabled = count === 0;
    }
    if (!els.list) return;

    if (cart.length === 0) {
      els.list.innerHTML =
        '<div class="cart-empty">' +
          '<span class="material-symbols-outlined" style="font-size:2.4rem;" aria-hidden="true">shopping_bag</span>' +
          '<p style="margin:0;font-weight:800;font-size:1.05rem;">Your bag is empty</p>' +
          '<p style="margin:0;font-size:0.88rem;color:var(--color-on-surface-variant);">Add a toy, match gear, or custom print to get started.</p>' +
          '<button type="button" class="chunky-btn chunky-btn--sm chunky-btn--primary" id="cart-empty-shop">Explore Shop</button>' +
        '</div>';
      var shopBtn = document.getElementById('cart-empty-shop');
      if (shopBtn) {
        shopBtn.addEventListener('click', function () {
          closeDrawer();
          var dept = document.getElementById('departments');
          if (dept) dept.scrollIntoView({ behavior: 'smooth' });
        });
      }
      return;
    }

    var html = cart.map(function (item) {
      var p = DATA.PRODUCTS[item.id];
      if (!p) return '';
      var customBadge = item.customNote
        ? '<span class="cart-item__custom-tag"><span class="material-symbols-outlined" style="font-size:0.8rem;" aria-hidden="true">palette</span>' + escapeHtml(item.customNote) + '</span>'
        : '';
      return (
        '<div class="cart-item" data-key="' + escapeAttr(item.key) + '">' +
          '<div class="cart-item__thumb">' +
            '<img src="' + p.thumb + '" alt="' + escapeAttr(p.name) + '" width="64" height="64">' +
          '</div>' +
          '<div class="cart-item__info">' +
            '<div class="cart-item__top">' +
              '<div>' +
                '<p class="cart-item__name">' + escapeHtml(p.name) + '</p>' +
                '<span class="cart-item__meta">' + escapeHtml(p.category) + ' · ' + DATA.formatINR(p.price) + ' each</span>' +
              '</div>' +
              '<button type="button" class="cart-item__remove" data-action="remove" data-key="' + escapeAttr(item.key) + '" aria-label="Remove ' + escapeAttr(p.name) + '">' +
                '<span class="material-symbols-outlined" style="font-size:1.15rem;" aria-hidden="true">delete</span>' +
              '</button>' +
            '</div>' +
            customBadge +
            '<div class="cart-item__controls">' +
              '<div class="qty-control">' +
                '<button type="button" data-action="dec" data-key="' + escapeAttr(item.key) + '" aria-label="Decrease quantity">−</button>' +
                '<span class="tabular-nums">' + item.qty + '</span>' +
                '<button type="button" data-action="inc" data-key="' + escapeAttr(item.key) + '" aria-label="Increase quantity">+</button>' +
              '</div>' +
              '<span class="cart-item__price tabular-nums">' + DATA.formatINR(p.price * item.qty) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    els.list.innerHTML = html;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, '&#39;');
  }

  function addItem(productId, sourceEl, customNote) {
    var p = DATA.PRODUCTS[productId];
    if (!p) return;
    var note = (customNote || '').trim();
    var key = note ? (productId + '::' + note) : productId;
    var existing = cart.find(function (i) { return i.key === key; });
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ key: key, id: productId, qty: 1, customNote: note });
    }
    saveCart();
    render();
    flyToBag(sourceEl, p.icon);
    showToast('Added ' + p.name + ' (' + DATA.formatINR(p.price) + ')');
  }

  function updateQty(key, delta) {
    var idx = cart.findIndex(function (i) { return i.key === key; });
    if (idx === -1) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    saveCart();
    render();
  }

  function removeItem(key) {
    cart = cart.filter(function (i) { return i.key !== key; });
    saveCart();
    render();
    showToast('Item removed from bag');
  }

  function clearCart() {
    cart = [];
    saveCart();
    render();
    showToast('Bag cleared');
  }

  function openDrawer() {
    if (!els.drawer || !els.backdrop) return;
    els.drawer.classList.add('is-open');
    els.drawer.setAttribute('aria-hidden', 'false');
    els.backdrop.classList.add('is-open');
    els.backdrop.setAttribute('aria-hidden', 'false');
    document.body.classList.add('drawer-open');
    if (global.__lenis) global.__lenis.stop();
    if (els.closeBtn) els.closeBtn.focus();
  }

  function closeDrawer() {
    if (!els.drawer || !els.backdrop) return;
    els.drawer.classList.remove('is-open');
    els.drawer.setAttribute('aria-hidden', 'true');
    els.backdrop.classList.remove('is-open');
    els.backdrop.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('drawer-open');
    if (global.__lenis) global.__lenis.start();
  }

  function openCatalogModal() {
    if (!els.modal || !els.modalBody) return;
    var items = Object.keys(DATA.PRODUCTS).map(function (id) { return DATA.PRODUCTS[id]; });
    els.modalBody.innerHTML = items.map(function (p) {
      return (
        '<div class="catalog-mini-card">' +
          '<div>' +
            '<span class="badge badge--surface">' + escapeHtml(p.category) + '</span>' +
            '<h4>' + escapeHtml(p.name) + '</h4>' +
            '<p>' + escapeHtml(p.unitLabel) + '</p>' +
          '</div>' +
          '<div class="catalog-mini-card__foot">' +
            '<span class="product-card__price tabular-nums">' + DATA.formatINR(p.price) + '</span>' +
            '<button type="button" class="chunky-btn chunky-btn--sm chunky-btn--ink" data-modal-add="' + escapeAttr(p.id) + '">Add</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');
    els.modal.classList.add('is-open');
    els.modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    if (global.__lenis) global.__lenis.stop();
  }

  function closeCatalogModal() {
    if (!els.modal) return;
    els.modal.classList.remove('is-open');
    els.modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (global.__lenis) global.__lenis.start();
  }

  function init() {
    els.cartBtn = document.getElementById('cart-button');
    els.badge = document.getElementById('cart-count');
    els.drawer = document.getElementById('cart-drawer');
    els.backdrop = document.getElementById('drawer-backdrop');
    els.closeBtn = document.getElementById('cart-close');
    els.list = document.getElementById('cart-items-list');
    els.drawerCount = document.getElementById('cart-drawer-count');
    els.subtotal = document.getElementById('cart-subtotal');
    els.checkoutBtn = document.getElementById('cart-checkout-btn');
    els.clearBtn = document.getElementById('cart-clear-btn');
    els.toast = document.getElementById('toast');
    els.toastMsg = document.getElementById('toast-msg');
    els.modal = document.getElementById('catalog-modal');
    els.modalBody = document.getElementById('catalog-modal-body');
    els.modalClose = document.getElementById('catalog-close');
    els.viewAllBtn = document.getElementById('view-all-btn');

    cart = loadCart();
    render();

    if (els.cartBtn) els.cartBtn.addEventListener('click', openDrawer);
    if (els.closeBtn) els.closeBtn.addEventListener('click', closeDrawer);
    if (els.backdrop) els.backdrop.addEventListener('click', closeDrawer);

    if (els.clearBtn) els.clearBtn.addEventListener('click', clearCart);
    if (els.checkoutBtn) {
      els.checkoutBtn.addEventListener('click', async function () {
        if (cart.length === 0) return;
        var SB = global.SUMIT_SUPABASE;
        if (!SB || !SB.isConfigured || !SB.client) {
          showToast('Order reserved! Configure Supabase to enable live COD checkout.');
          closeDrawer();
          return;
        }
        var user = await SB.getUser();
        if (!user) {
          showToast('Please log in to place your Cash on Delivery order.');
          setTimeout(function () {
            global.location.href = 'login.html?next=index.html';
          }, 900);
          return;
        }
        openCheckoutModal();
      });
    }

    var checkoutClose = document.getElementById('checkout-close');
    var checkoutModal = document.getElementById('checkout-modal');
    var checkoutForm = document.getElementById('checkout-form');
    if (checkoutClose) checkoutClose.addEventListener('click', closeCheckoutModal);
    if (checkoutModal) {
      checkoutModal.addEventListener('click', function (e) {
        if (e.target === checkoutModal) closeCheckoutModal();
      });
    }
    if (checkoutForm) {
      checkoutForm.addEventListener('submit', handleCodCheckout);
    }

    if (els.list) {
      els.list.addEventListener('click', function (e) {
        var btn = e.target.closest('button[data-action]');
        if (!btn) return;
        var key = btn.getAttribute('data-key');
        var action = btn.getAttribute('data-action');
        if (action === 'inc') updateQty(key, 1);
        else if (action === 'dec') updateQty(key, -1);
        else if (action === 'remove') removeItem(key);
      });
    }

    // Bind all Add-to-Bag buttons via delegation so dynamic DB products also work
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.add-to-bag');
      if (!btn || btn.disabled) return;
      var pid = btn.getAttribute('data-product-id');
      if (!pid) return;
      var customNote = '';
      if ((pid === 'custom-tee' || pid === 'custom-mug' || pid === 'photo-print') && global.SUMIT_STUDIO) {
        customNote = global.SUMIT_STUDIO.getCustomLabel(pid);
      }
      addItem(pid, btn, customNote);
    });

    // Quick catalog modal
    if (els.viewAllBtn) els.viewAllBtn.addEventListener('click', openCatalogModal);
    if (els.modalClose) els.modalClose.addEventListener('click', closeCatalogModal);
    if (els.modal) {
      els.modal.addEventListener('click', function (e) {
        if (e.target === els.modal) {
          closeCatalogModal();
          return;
        }
        var addBtn = e.target.closest('[data-modal-add]');
        if (addBtn) {
          addItem(addBtn.getAttribute('data-modal-add'), addBtn, '');
        }
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (els.drawer && els.drawer.classList.contains('is-open')) closeDrawer();
        if (els.modal && els.modal.classList.contains('is-open')) closeCatalogModal();
      }
    });
  }

  async function openCheckoutModal() {
    var modal = document.getElementById('checkout-modal');
    var preview = document.getElementById('checkout-total-preview');
    var alertEl = document.getElementById('checkout-alert');
    var settings = global.SUMIT_SHOP_SETTINGS || {};
    var delivery = Number(settings.delivery_charge || 0);
    if (settings.is_shop_open === false) {
      showToast('Shop is currently closed for online orders.');
      return;
    }
    if (alertEl) { alertEl.className = 'auth-alert'; alertEl.textContent = ''; }
    if (preview) {
      preview.textContent = DATA.formatINR(subtotal() + delivery) + (delivery > 0 ? ' (incl. ' + DATA.formatINR(delivery) + ' delivery)' : '');
    }

    var SB = global.SUMIT_SUPABASE;
    if (SB && SB.isConfigured) {
      var profile = await SB.getProfile();
      if (profile) {
        var nameEl = document.getElementById('checkout-name');
        var phoneEl = document.getElementById('checkout-phone');
        if (nameEl && !nameEl.value && profile.full_name) nameEl.value = profile.full_name;
        if (phoneEl && !phoneEl.value && profile.phone) phoneEl.value = profile.phone;
      }
    }

    closeDrawer();
    if (modal) {
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
      if (global.__lenis) global.__lenis.stop();
    }
  }

  function closeCheckoutModal() {
    var modal = document.getElementById('checkout-modal');
    if (modal) {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
      if (global.__lenis) global.__lenis.start();
    }
  }

  async function handleCodCheckout(e) {
    e.preventDefault();
    var SB = global.SUMIT_SUPABASE;
    var alertEl = document.getElementById('checkout-alert');
    var submitBtn = document.getElementById('checkout-submit-btn');
    var name = (document.getElementById('checkout-name').value || '').trim();
    var phone = (document.getElementById('checkout-phone').value || '').trim();
    var address = (document.getElementById('checkout-address').value || '').trim();
    var notes = (document.getElementById('checkout-notes').value || '').trim();

    function setErr(msg) {
      if (!alertEl) return;
      alertEl.className = 'auth-alert is-visible auth-alert--error';
      alertEl.textContent = msg;
    }

    if (name.length < 2) { setErr('Please enter your full name.'); return; }
    if (phone.length < 8) { setErr('Please enter a valid phone number.'); return; }
    if (address.length < 5) { setErr('Please enter your full delivery address.'); return; }

    var itemsPayload = cart.map(function (i) {
      return {
        product_id: i.id,
        quantity: i.qty,
        custom_note: i.customNote || '',
        design_url: i.designUrl || ''
      };
    });

    if (submitBtn) { submitBtn.disabled = true; }
    try {
      var res = await SB.client.rpc('create_cod_order', {
        p_customer_name: name,
        p_phone: phone,
        p_address: address,
        p_items: itemsPayload,
        p_notes: notes
      });

      if (res.error) {
        setErr(res.error.message || 'Could not place order. Please try again.');
        if (submitBtn) submitBtn.disabled = false;
        return;
      }

      var data = res.data || {};
      clearCart();
      closeCheckoutModal();
      showToast('Order ' + (data.order_number || '') + ' placed (COD · ' + DATA.formatINR(data.total) + ')!');
    } catch (err) {
      setErr(err.message || 'Order failed. Please try again.');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  global.SUMIT_CART = {
    init: init,
    addItem: addItem,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    showToast: showToast,
    refresh: render
  };
})(window);
