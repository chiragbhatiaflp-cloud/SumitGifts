/* ==========================================================================
   Sumit Gifts — Application Bootstrap (Safe Progressive Enhancement)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', function () {
  'use strict';

  var modules = [
    { name: 'cart', ref: window.SUMIT_CART },
    { name: 'print-studio', ref: window.SUMIT_STUDIO },
    { name: 'hero-3d', ref: window.SUMIT_HERO_3D },
    { name: 'shop-gallery', ref: window.SUMIT_GALLERY },
    { name: 'animations', ref: window.SUMIT_ANIM }
  ];

  modules.forEach(function (mod) {
    try {
      if (mod.ref && typeof mod.ref.init === 'function') {
        mod.ref.init();
      }
    } catch (err) {
      console.warn('[Sumit Gifts] Failed to initialize module "' + mod.name + '":', err);
    }
  });
});
