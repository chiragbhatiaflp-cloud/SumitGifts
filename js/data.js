/* ==========================================================================
   Sumit Gifts — Product Catalog & Default Cart Seed
   ========================================================================== */

(function (global) {
  'use strict';

  var PRODUCTS = {
    'custom-tee': {
      id: 'custom-tee',
      name: '240 GSM Custom Cotton Tee',
      category: 'Custom Print',
      price: 399,
      unitLabel: 'DTF & Vinyl · XS–3XL',
      thumb: 'assets/art/print-studio.svg',
      icon: 'checkroom'
    },
    'custom-mug': {
      id: 'custom-mug',
      name: '330ml Ceramic & Magic Mug',
      category: 'Custom Print',
      price: 249,
      unitLabel: 'Gloss / Magic Finish',
      thumb: 'assets/art/print-studio.svg',
      icon: 'local_cafe'
    },
    'photo-print': {
      id: 'photo-print',
      name: 'Instant 300 GSM Photo Print',
      category: 'Custom Print',
      price: 49,
      unitLabel: '4×6 to A3 · Framed',
      thumb: 'assets/art/print-studio.svg',
      icon: 'photo_frame'
    },
    'cricket-bat': {
      id: 'cricket-bat',
      name: 'Kashmir Willow Street Bat',
      category: 'Cricket',
      price: 1499,
      unitLabel: 'Size SH · Scoop Profile',
      thumb: 'assets/art/sports-cricket.svg',
      icon: 'sports_cricket'
    },
    'badminton-kit': {
      id: 'badminton-kit',
      name: 'Carbon Twin Racket Kit',
      category: 'Badminton',
      price: 1199,
      unitLabel: '2 Rackets + 6 Shuttles',
      thumb: 'assets/art/sports-badminton.svg',
      icon: 'sports_tennis'
    },
    'carrom-chess': {
      id: 'carrom-chess',
      name: 'Tournament Carrom & Chess',
      category: 'Gaming',
      price: 1899,
      unitLabel: '32 Inch · Birch-Ply',
      thumb: 'assets/art/sports-carrom.svg',
      icon: 'extension'
    },
    'windup-bot': {
      id: 'windup-bot',
      name: 'Retro Wind-Up Bot',
      category: 'Toys',
      price: 449,
      unitLabel: 'Tin Wind-Up · Ages 3–14',
      thumb: 'assets/art/toys-box.jpg',
      icon: 'smart_toy'
    },
    'wood-blocks': {
      id: 'wood-blocks',
      name: '60-Pc Wood Blocks',
      category: 'Toys',
      price: 699,
      unitLabel: 'Chunky Beechwood Set',
      thumb: 'assets/art/toys-box.jpg',
      icon: 'toys'
    },
    'steel-flask': {
      id: 'steel-flask',
      name: 'Matte Steel Flask',
      category: 'Essentials',
      price: 599,
      unitLabel: 'Double-Wall · 500 ml',
      thumb: 'assets/art/essentials.svg',
      icon: 'water_bottle'
    },
    'dot-journal': {
      id: 'dot-journal',
      name: 'Dot-Grid Journal',
      category: 'Essentials',
      price: 299,
      unitLabel: 'Hardcover · 160 Pages',
      thumb: 'assets/art/essentials.svg',
      icon: 'menu_book'
    }
  };

  // Seed initial bag with 2 items so header counter matches reference (2)
  var DEFAULT_CART = [
    { key: 'custom-tee::Preset: Bolt', id: 'custom-tee', qty: 1, customNote: 'Preset: Bolt' },
    { key: 'windup-bot', id: 'windup-bot', qty: 1, customNote: '' }
  ];

  function formatINR(value) {
    return '₹' + Number(value || 0).toLocaleString('en-IN');
  }

  global.SUMIT_DATA = {
    PRODUCTS: PRODUCTS,
    DEFAULT_CART: DEFAULT_CART,
    formatINR: formatINR
  };
})(window);
