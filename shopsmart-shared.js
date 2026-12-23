/**
 * ============================================================================
 * ShopSmart Shared Core Library (Data, State, Modals & Navigation)
 * ============================================================================
 * Shared across all pages: index, categories, deals, compare, about, 404
 */

const STORAGE_KEY = 'shopsmart_fyp_state_v1';
const API_BASE = 'http://localhost:5000/api';
let isBackendOnline = false;

// 12 Products Universal E-Commerce Dataset
const SHOP_PRODUCTS = [
  {
    id: 'p1',
    name: 'Sony WH-1000XM5 Wireless ANC Headphones',
    brand: 'Sony',
    category: 'Audio',
    artwork: 'headphones',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&auto=format&fit=crop&q=80',
    color: '#4f46e5',
    popularity: 98,
    ecoFriendly: true,
    ecoNote: 'Made with recycled automotive plastics & plastic-free packaging',
    specs: { Battery: '30 Hours', Connectivity: 'Bluetooth 5.2 / Multipoint', Weight: '250g', Warranty: '1 Year' },
    priceHistory: [399, 385, 379, 368, 349, 329],
    stores: [
      { name: 'Amazon', price: 348, shipping: 0, inStock: true, niche: false, url: 'https://amazon.com' },
      { name: 'BestBuy', price: 349, shipping: 0, inStock: true, niche: false, url: 'https://bestbuy.com' },
      { name: 'SoundCraft Local', price: 329, shipping: 0, inStock: true, niche: true, url: 'https://soundcraft.example.com' },
      { name: 'Walmart', price: 359, shipping: 0, inStock: true, niche: false, url: 'https://walmart.com' },
      { name: 'Daraz Mall', price: 365, shipping: 5, inStock: false, niche: false, url: 'https://daraz.pk' }
    ],
    reviews: [
      { user: 'Ayesha K.', rating: 5, verified: true, date: '2026-11-10', comment: 'Best noise cancellation for studying and flights. Found it $20 cheaper at SoundCraft Local via ShopSmart!' },
      { user: 'Bilal M.', rating: 4.5, verified: true, date: '2026-11-02', comment: 'Super comfortable for 8-hour coding sessions. Call quality is crystal clear.' }
    ]
  },
  {
    id: 'p2',
    name: 'MacBook Air 13" M3 (16GB RAM, 512GB SSD)',
    brand: 'Apple',
    category: 'Laptops',
    artwork: 'laptop',
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=700&auto=format&fit=crop&q=80',
    color: '#0f172a',
    popularity: 99,
    ecoFriendly: true,
    ecoNote: '100% recycled aluminum enclosure & carbon-neutral shipping',
    specs: { Processor: 'Apple M3 8-Core', Memory: '16GB Unified', Storage: '512GB SSD', Battery: '18 Hours' },
    priceHistory: [1299, 1299, 1249, 1199, 1179, 1149],
    stores: [
      { name: 'Apple Store', price: 1299, shipping: 0, inStock: true, niche: false, url: 'https://apple.com' },
      { name: 'BestBuy', price: 1149, shipping: 0, inStock: true, niche: false, url: 'https://bestbuy.com' },
      { name: 'Amazon', price: 1169, shipping: 0, inStock: true, niche: false, url: 'https://amazon.com' },
      { name: 'TechBazaar Indie', price: 1185, shipping: 0, inStock: true, niche: true, url: 'https://techbazaar.example.com' }
    ],
    reviews: [
      { user: 'Usman T.', rating: 5, verified: true, date: '2026-11-18', comment: 'Silent, fast, and saved $150 instantly by comparing BestBuy against the official store.' },
      { user: 'Sara R.', rating: 5, verified: true, date: '2026-10-29', comment: 'Handles full-stack development and Figma smoothly without heating up.' }
    ]
  },
  {
    id: 'p3',
    name: 'Samsung Galaxy S25 5G (256GB)',
    brand: 'Samsung',
    category: 'Smartphones',
    artwork: 'phone',
    image: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=700&auto=format&fit=crop&q=80',
    color: '#2563eb',
    popularity: 95,
    ecoFriendly: true,
    ecoNote: 'Recycled ocean-bound plastics & 7 years of OS updates',
    specs: { Display: '6.2" 120Hz AMOLED', Camera: '50MP Triple AI', Storage: '256GB', Battery: '4000mAh' },
    priceHistory: [859, 849, 829, 799, 789, 769],
    stores: [
      { name: 'Samsung Direct', price: 859, shipping: 0, inStock: true, niche: false, url: 'https://samsung.com' },
      { name: 'Amazon', price: 789, shipping: 0, inStock: true, niche: false, url: 'https://amazon.com' },
      { name: 'Daraz Mall', price: 769, shipping: 8, inStock: true, niche: false, url: 'https://daraz.pk' },
      { name: 'BestBuy', price: 799, shipping: 0, inStock: true, niche: false, url: 'https://bestbuy.com' }
    ],
    reviews: [
      { user: 'Hamza A.', rating: 4.5, verified: true, date: '2026-11-14', comment: 'Compact flagship with an awesome camera. Price comparison saved me almost $80.' }
    ]
  },
  {
    id: 'p4',
    name: 'Garmin Forerunner 265 GPS Running Watch',
    brand: 'Garmin',
    category: 'Wearables',
    artwork: 'watch',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&auto=format&fit=crop&q=80',
    color: '#059669',
    popularity: 86,
    ecoFriendly: false,
    ecoNote: 'Standard retail packaging',
    specs: { Display: '1.3" AMOLED', GPS: 'Multi-Band GNSS', Battery: '13 Days', WaterRating: '5 ATM' },
    priceHistory: [449, 449, 439, 429, 399, 389],
    stores: [
      { name: 'Amazon', price: 419, shipping: 0, inStock: true, niche: false, url: 'https://amazon.com' },
      { name: 'RunGear Niche', price: 389, shipping: 0, inStock: true, niche: true, url: 'https://rungear.example.com' },
      { name: 'Target', price: 449, shipping: 0, inStock: true, niche: false, url: 'https://target.com' },
      { name: 'Walmart', price: 425, shipping: 0, inStock: false, niche: false, url: 'https://walmart.com' }
    ],
    reviews: [
      { user: 'Zainab N.', rating: 5, verified: true, date: '2026-11-05', comment: 'Incredibly accurate GPS and training readiness stats. RunGear Niche had the best deal.' }
    ]
  },
  {
    id: 'p5',
    name: 'Dell XPS 14 OLED Creator Laptop (16GB, 1TB)',
    brand: 'Dell',
    category: 'Laptops',
    artwork: 'laptop',
    image: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=700&auto=format&fit=crop&q=80',
    color: '#475569',
    popularity: 88,
    ecoFriendly: true,
    ecoNote: 'EPEAT Gold certified with low-emissions recycled aluminum',
    specs: { Display: '14.5" 3.2K OLED', Processor: 'Intel Core Ultra 7', Storage: '1TB NVMe', Weight: '1.68kg' },
    priceHistory: [1699, 1649, 1599, 1549, 1499, 1479],
    stores: [
      { name: 'Dell Official', price: 1599, shipping: 0, inStock: true, niche: false, url: 'https://dell.com' },
      { name: 'BestBuy', price: 1499, shipping: 0, inStock: true, niche: false, url: 'https://bestbuy.com' },
      { name: 'Amazon', price: 1479, shipping: 0, inStock: true, niche: false, url: 'https://amazon.com' },
      { name: 'TechBazaar Indie', price: 1510, shipping: 0, inStock: true, niche: true, url: 'https://techbazaar.example.com' }
    ],
    reviews: [
      { user: 'Kamran S.', rating: 4.5, verified: true, date: '2026-10-21', comment: 'Stunning OLED screen for video editing and UI design.' }
    ]
  },
  {
    id: 'p6',
    name: 'EcoFlow Smart Air Purifier HEPA-13',
    brand: 'EcoFlow',
    category: 'Home & Eco',
    artwork: 'eco',
    image: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=700&auto=format&fit=crop&q=80',
    color: '#10b981',
    popularity: 84,
    ecoFriendly: true,
    ecoNote: 'Energy Star Ultra-Low Wattage + Biodegradable Filter Frame',
    specs: { Coverage: '650 sq ft', Noise: '22dB Sleep Mode', Filter: 'True HEPA-13', Power: '18W Eco' },
    priceHistory: [249, 239, 229, 219, 199, 189],
    stores: [
      { name: 'GreenHome Co-op', price: 189, shipping: 0, inStock: true, niche: true, url: 'https://greenhome.example.com' },
      { name: 'Amazon', price: 215, shipping: 0, inStock: true, niche: false, url: 'https://amazon.com' },
      { name: 'Target', price: 229, shipping: 0, inStock: true, niche: false, url: 'https://target.com' },
      { name: 'Walmart', price: 219, shipping: 6, inStock: true, niche: false, url: 'https://walmart.com' }
    ],
    reviews: [
      { user: 'Hina F.', rating: 5, verified: true, date: '2026-11-12', comment: 'Quiet and eco-friendly. Noticeable air quality improvement in my apartment.' }
    ]
  },
  {
    id: 'p7',
    name: 'Fujifilm X-S20 Mirrorless Camera Kit',
    brand: 'Fujifilm',
    category: 'Cameras',
    artwork: 'camera',
    image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=700&auto=format&fit=crop&q=80',
    color: '#dc2626',
    popularity: 82,
    ecoFriendly: false,
    ecoNote: 'Standard manufacturer packaging',
    specs: { Sensor: '26.1MP X-Trans 4', Video: '6.2K/30p Open Gate', IBIS: '7-Stop Stabilization', Weight: '491g' },
    priceHistory: [1399, 1399, 1349, 1329, 1299, 1269],
    stores: [
      { name: 'Amazon', price: 1349, shipping: 0, inStock: true, niche: false, url: 'https://amazon.com' },
      { name: 'LensCraft Local', price: 1269, shipping: 0, inStock: true, niche: true, url: 'https://lenscraft.example.com' },
      { name: 'BestBuy', price: 1399, shipping: 0, inStock: false, niche: false, url: 'https://bestbuy.com' }
    ],
    reviews: [
      { user: 'Omar D.', rating: 5, verified: true, date: '2026-11-01', comment: 'Film simulations are gorgeous straight out of camera. Saved $130 with LensCraft Local.' }
    ]
  },
  {
    id: 'p8',
    name: 'Apple Watch Series 10 GPS (42mm)',
    brand: 'Apple',
    category: 'Wearables',
    artwork: 'watch',
    image: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=700&auto=format&fit=crop&q=80',
    color: '#7c3aed',
    popularity: 94,
    ecoFriendly: true,
    ecoNote: 'Carbon Neutral certified with 100% recycled cobalt battery',
    specs: { Display: 'Wide-Angle OLED', Sensors: 'ECG, Sleep Apnea, Temp', WaterRating: '50m Swimproof', Charging: 'Fast Charge 30m' },
    priceHistory: [399, 399, 389, 379, 359, 349],
    stores: [
      { name: 'Apple Store', price: 399, shipping: 0, inStock: true, niche: false, url: 'https://apple.com' },
      { name: 'Walmart', price: 349, shipping: 0, inStock: true, niche: false, url: 'https://walmart.com' },
      { name: 'Amazon', price: 359, shipping: 0, inStock: true, niche: false, url: 'https://amazon.com' },
      { name: 'Target', price: 369, shipping: 0, inStock: true, niche: false, url: 'https://target.com' }
    ],
    reviews: [
      { user: 'Fatima Z.', rating: 4.5, verified: true, date: '2026-11-16', comment: 'Thinner design feels great all day. Fast charging is a huge upgrade.' }
    ]
  },
  {
    id: 'p9',
    name: 'Sonos Era 100 Smart Wireless Speaker',
    brand: 'Sonos',
    category: 'Audio',
    artwork: 'speaker',
    image: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=700&auto=format&fit=crop&q=80',
    color: '#ea580c',
    popularity: 85,
    ecoFriendly: true,
    ecoNote: 'Post-consumer recycled plastic & low idle power draw',
    specs: { Audio: 'Dual-Tweeter Stereo', Connectivity: 'Wi-Fi 6, Bluetooth, AirPlay 2', Voice: 'Alexa & Sonos Voice', Tuning: 'Trueplay' },
    priceHistory: [249, 249, 229, 219, 199, 199],
    stores: [
      { name: 'BestBuy', price: 219, shipping: 0, inStock: true, niche: false, url: 'https://bestbuy.com' },
      { name: 'SoundCraft Local', price: 199, shipping: 0, inStock: true, niche: true, url: 'https://soundcraft.example.com' },
      { name: 'Amazon', price: 219, shipping: 0, inStock: true, niche: false, url: 'https://amazon.com' },
      { name: 'Target', price: 249, shipping: 0, inStock: true, niche: false, url: 'https://target.com' }
    ],
    reviews: [
      { user: 'Tariq W.', rating: 4.5, verified: true, date: '2026-10-19', comment: 'Rich room-filling sound for its compact footprint.' }
    ]
  },
  {
    id: 'p10',
    name: 'Breville Barista Express Espresso Machine',
    brand: 'Breville',
    category: 'Home & Eco',
    artwork: 'home',
    image: 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=700&auto=format&fit=crop&q=80',
    color: '#b45309',
    popularity: 91,
    ecoFriendly: false,
    ecoNote: 'Durable stainless steel design built for 10+ year lifespan',
    specs: { Grinder: 'Built-in Conical Burr', Pressure: '15-Bar Italian Pump', Heating: 'PID Temp Control', Tank: '2L Removable' },
    priceHistory: [749, 749, 699, 679, 649, 629],
    stores: [
      { name: 'Amazon', price: 649, shipping: 0, inStock: true, niche: false, url: 'https://amazon.com' },
      { name: 'Target', price: 699, shipping: 0, inStock: true, niche: false, url: 'https://target.com' },
      { name: 'RoastHouse Niche', price: 629, shipping: 0, inStock: true, niche: true, url: 'https://roasthouse.example.com' },
      { name: 'Walmart', price: 679, shipping: 0, inStock: true, niche: false, url: 'https://walmart.com' }
    ],
    reviews: [
      { user: 'Nadia P.', rating: 5, verified: true, date: '2026-11-08', comment: 'Cafe-grade lattes at home every morning. Saved $120 off MSRP!' }
    ]
  },
  {
    id: 'p11',
    name: 'Google Pixel 9 Pro (256GB Unlocked)',
    brand: 'Google',
    category: 'Smartphones',
    artwork: 'phone',
    image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=700&auto=format&fit=crop&q=80',
    color: '#0d9488',
    popularity: 90,
    ecoFriendly: true,
    ecoNote: '100% recycled aluminum frame & plastic-free box',
    specs: { Display: '6.3" Super Actua', Camera: '50MP + 48MP Telephoto', Chip: 'Google Tensor G4', Updates: '7 Years OS' },
    priceHistory: [1099, 1049, 999, 949, 919, 899],
    stores: [
      { name: 'Google Store', price: 999, shipping: 0, inStock: true, niche: false, url: 'https://store.google.com' },
      { name: 'BestBuy', price: 899, shipping: 0, inStock: true, niche: false, url: 'https://bestbuy.com' },
      { name: 'Amazon', price: 919, shipping: 0, inStock: true, niche: false, url: 'https://amazon.com' },
      { name: 'Daraz Mall', price: 945, shipping: 5, inStock: true, niche: false, url: 'https://daraz.pk' }
    ],
    reviews: [
      { user: 'Salman H.', rating: 4.5, verified: true, date: '2026-11-11', comment: 'Unmatched still photography and clean Android experience.' }
    ]
  },
  {
    id: 'p12',
    name: 'EcoWatt Solar Portable Power Station 500Wh',
    brand: 'EcoFlow',
    category: 'Home & Eco',
    artwork: 'eco',
    image: 'https://images.unsplash.com/photo-1620714223084-8fcacc6dfd8d?w=700&auto=format&fit=crop&q=80',
    color: '#16a34a',
    popularity: 87,
    ecoFriendly: true,
    ecoNote: 'Solar-ready LiFePO4 battery (3,000+ cycles) for clean backup power',
    specs: { Capacity: '512Wh LiFePO4', Output: '600W AC Pure Sine', ChargeTime: '60 Min Fast Charge', Weight: '6.1kg' },
    priceHistory: [499, 479, 449, 429, 399, 379],
    stores: [
      { name: 'GreenHome Co-op', price: 379, shipping: 0, inStock: true, niche: true, url: 'https://greenhome.example.com' },
      { name: 'Amazon', price: 399, shipping: 0, inStock: true, niche: false, url: 'https://amazon.com' },
      { name: 'Walmart', price: 429, shipping: 0, inStock: true, niche: false, url: 'https://walmart.com' },
      { name: 'Daraz Mall', price: 415, shipping: 10, inStock: true, niche: false, url: 'https://daraz.pk' }
    ],
    reviews: [
      { user: 'Imran Q.', rating: 5, verified: true, date: '2026-11-19', comment: 'Lifesaver during load-shedding for my laptop and Wi-Fi router. Charges super fast!' }
    ]
  }
];

// Shared Application State
const sharedState = {
  products: JSON.parse(JSON.stringify(SHOP_PRODUCTS)),
  user: null,
  browsingHistory: [],
  shoppingLists: [
    { id: 'list-default', name: 'My Wishlist', items: [{ productId: 'p1', checked: false }] }
  ],
  priceAlerts: [
    { id: 'alert-1', productId: 'p2', targetPrice: 1120, triggered: false }
  ],
  compareIds: []
};

// Storage Load & Save
function loadSharedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.user) sharedState.user = saved.user;
    if (Array.isArray(saved.browsingHistory)) sharedState.browsingHistory = saved.browsingHistory;
    if (Array.isArray(saved.shoppingLists)) sharedState.shoppingLists = saved.shoppingLists;
    if (Array.isArray(saved.priceAlerts)) sharedState.priceAlerts = saved.priceAlerts;
    if (Array.isArray(saved.compareIds)) sharedState.compareIds = saved.compareIds;
    if (saved.customReviews) {
      Object.entries(saved.customReviews).forEach(([pid, revs]) => {
        const p = sharedState.products.find(x => x.id === pid);
        if (p && Array.isArray(revs)) p.reviews = [...revs, ...p.reviews];
      });
    }
  } catch (err) {
    console.warn('Could not load ShopSmart shared state:', err);
  }
}

function saveSharedState() {
  try {
    const customReviews = {};
    sharedState.products.forEach(p => {
      const orig = SHOP_PRODUCTS.find(o => o.id === p.id);
      if (orig && p.reviews.length > orig.reviews.length) {
        customReviews[p.id] = p.reviews.slice(0, p.reviews.length - orig.reviews.length);
      }
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      user: sharedState.user,
      browsingHistory: sharedState.browsingHistory.slice(0, 12),
      shoppingLists: sharedState.shoppingLists,
      priceAlerts: sharedState.priceAlerts,
      compareIds: sharedState.compareIds,
      customReviews
    }));
  } catch (err) {
    console.warn('Could not save ShopSmart shared state:', err);
  }
}

// Utility Calculations
function getBestStore(product) {
  if (!product || !product.stores || !product.stores.length) {
    return { name: 'Retailer', price: 0, shipping: 0, inStock: true };
  }
  const inStockStores = product.stores.filter(s => s.inStock);
  const pool = inStockStores.length ? inStockStores : product.stores;
  return pool.reduce((best, cur) => ((cur.price + cur.shipping) < (best.price + best.shipping) ? cur : best), pool[0]);
}

function getHighestPrice(product) {
  if (!product || !product.stores || !product.stores.length) return 0;
  return Math.max(...product.stores.map(s => s.price + s.shipping));
}

function getSavings(product) {
  const best = getBestStore(product);
  const high = getHighestPrice(product);
  return Math.max(0, high - (best.price + best.shipping));
}

function getAverageRating(product) {
  if (!product) return 0;
  // Amazon marketplace listings ship a rating without individual review rows
  if (!product.reviews || !product.reviews.length) return Number(product.rating) || 0;
  const sum = product.reviews.reduce((acc, r) => acc + r.rating, 0);
  return Number((sum / product.reviews.length).toFixed(1));
}

// Prices are stored in USD; the PKR equivalent is shown right alongside them.
const PKR_PER_USD = 278;

function formatCurrency(num) {
  return '$' + Number(num).toLocaleString('en-US', { maximumFractionDigits: 0 });
}

function formatPkr(num) {
  return 'PKR ' + Math.round(Number(num) * PKR_PER_USD).toLocaleString('en-US');
}

// USD with the PKR equivalent underneath (use in template literals)
function formatPriceBoth(num) {
  return `${formatCurrency(num)}<span class="block text-[10px] font-semibold text-slate-400 dark:text-slate-500">≈ ${formatPkr(num)}</span>`;
}

// Inline dual price for sentences, lists and tables
function formatPriceInline(num) {
  return `${formatCurrency(num)} (${formatPkr(num)})`;
}

// Auto Store Search URL Generator for Real-World Retailers
function buildStoreSearchUrl(storeName, productName, rawUrl) {
  const store = (storeName || '').trim().toLowerCase();
  const q = encodeURIComponent((productName || '').trim());

  if (store.includes('amazon')) {
    return `https://www.amazon.com/s?k=${q}`;
  }
  if (store.includes('bestbuy') || store.includes('best buy')) {
    return `https://www.bestbuy.com/site/searchpage.jsp?st=${q}`;
  }
  if (store.includes('walmart')) {
    return `https://www.walmart.com/search?q=${q}`;
  }
  if (store.includes('target')) {
    return `https://www.target.com/s?searchTerm=${q}`;
  }
  if (store.includes('apple')) {
    return `https://www.apple.com/us/search/${q}?src=globalnav`;
  }
  if (store.includes('samsung')) {
    return `https://www.samsung.com/us/search/searchresult/?searchvalue=${q}`;
  }
  if (store.includes('dell')) {
    return `https://www.dell.com/en-us/search/${q}`;
  }
  if (store.includes('google')) {
    return `https://store.google.com/search?q=${q}`;
  }
  if (store.includes('daraz')) {
    return `https://www.daraz.pk/catalog/?q=${q}`;
  }
  if (store.includes('newegg')) {
    return `https://www.newegg.com/p/pl?d=${q}`;
  }
  if (store.includes('ebay')) {
    return `https://www.ebay.com/sch/i.html?_nkw=${q}`;
  }
  if (store.includes('olx')) {
    return `https://www.olx.com.pk/items/q-${q}`;
  }
  if (store.includes('etsy')) {
    return `https://www.etsy.com/search?q=${q}`;
  }
  if (store.includes('general')) {
    return `https://www.google.com/search?tbm=shop&q=${q}`;
  }
  if (rawUrl && !rawUrl.includes('example.com') && (rawUrl.startsWith('http') || rawUrl.startsWith('seller.html'))) {
    return rawUrl;
  }
  return `https://www.google.com/search?q=${encodeURIComponent((storeName ? storeName + ' ' : '') + productName)}`;
}

function renderStars(rating) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.4 ? 1 : 0;
  const empty = 5 - full - half;
  return `<span class="text-amber-400 tracking-tight" aria-label="${rating} out of 5 stars">${'★'.repeat(full)}${half ? '★' : ''}<span class="text-slate-300 dark:text-slate-600">${'★'.repeat(empty)}</span></span>`;
}

// Real High-Resolution Product Photography
const PRODUCT_IMAGES = {
  p1: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&auto=format&fit=crop&q=80',
  p2: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=700&auto=format&fit=crop&q=80',
  p3: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=700&auto=format&fit=crop&q=80',
  p4: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&auto=format&fit=crop&q=80',
  p5: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=700&auto=format&fit=crop&q=80',
  p6: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=700&auto=format&fit=crop&q=80',
  p7: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=700&auto=format&fit=crop&q=80',
  p8: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=700&auto=format&fit=crop&q=80',
  p9: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=700&auto=format&fit=crop&q=80',
  p10: 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=700&auto=format&fit=crop&q=80',
  p11: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=700&auto=format&fit=crop&q=80',
  p12: 'https://images.unsplash.com/photo-1620714223084-8fcacc6dfd8d?w=700&auto=format&fit=crop&q=80'
};

const TYPE_IMAGES = {
  headphones: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&auto=format&fit=crop&q=80',
  laptop: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=700&auto=format&fit=crop&q=80',
  phone: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=700&auto=format&fit=crop&q=80',
  watch: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&auto=format&fit=crop&q=80',
  camera: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=700&auto=format&fit=crop&q=80',
  speaker: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=700&auto=format&fit=crop&q=80',
  home: 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=700&auto=format&fit=crop&q=80',
  eco: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=700&auto=format&fit=crop&q=80'
};

// Real Product Image with Fallback Vector Artwork Generator
function getProductArtwork(typeOrId, accentColor = '#4f46e5', customImage = null, name = 'Product') {
  let artType = 'home';
  let color = accentColor;
  let img = customImage;
  let prodName = name;

  if (typeof typeOrId === 'object' && typeOrId !== null) {
    artType = typeOrId.artwork || 'home';
    color = typeOrId.color || accentColor;
    img = typeOrId.image || PRODUCT_IMAGES[typeOrId.id];
    prodName = typeOrId.name || name;
  } else if (typeof typeOrId === 'string') {
    if (PRODUCT_IMAGES[typeOrId]) {
      img = PRODUCT_IMAGES[typeOrId];
    } else {
      artType = typeOrId;
      img = customImage || TYPE_IMAGES[typeOrId];
    }
  }

  const finalImg = img || TYPE_IMAGES[artType] || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&auto=format&fit=crop&q=80';

  const icons = {
    headphones: `<path stroke-linecap="round" stroke-linejoin="round" d="M4 13a8 8 0 0116 0v5a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3M4 13v5a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H4"/>`,
    laptop: `<rect x="3" y="4" width="18" height="12" rx="2"/><path stroke-linecap="round" d="M2 20h20"/>`,
    phone: `<rect x="7" y="2" width="10" height="20" rx="2.5"/><line x1="12" y1="18" x2="12.01" y2="18" stroke-width="2.5" stroke-linecap="round"/>`,
    watch: `<rect x="7" y="6" width="10" height="12" rx="3"/><path d="M9 6V3h6v3M9 18v3h6v-3"/>`,
    camera: `<path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/>`,
    home: `<path d="M3 10l9-7 9 7v10a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><path d="M9 22V12h6v10"/>`,
    eco: `<path stroke-linecap="round" stroke-linejoin="round" d="M12 22c4-4 8-7.5 8-13a8 8 0 10-16 0c0 5.5 4 9 8 13z"/><path stroke-linecap="round" d="M12 22V11"/>`,
    speaker: `<rect x="6" y="3" width="12" height="18" rx="3"/><circle cx="12" cy="14" r="3.5"/><circle cx="12" cy="7.5" r="1"/>`
  };

  return `
    <div class="w-full h-44 rounded-2xl relative overflow-hidden bg-slate-100 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-800 flex items-center justify-center group/art shadow-sm">
      <img src="${finalImg}" alt="${prodName}" loading="lazy" class="w-full h-full object-cover object-center transition-transform duration-500 group-hover/art:scale-105" onerror="this.style.display='none'; this.nextElementSibling.classList.remove('hidden');" />
      <div class="hidden w-full h-full items-center justify-center absolute inset-0" style="background: linear-gradient(135deg, ${color}18 0%, ${color}35 100%);">
        <svg class="w-16 h-16 transition-transform duration-300 group-hover/art:scale-110" style="color: ${color};" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24">
          ${icons[artType] || icons.home}
        </svg>
      </div>
      <div class="absolute inset-0 bg-gradient-to-t from-slate-950/25 via-transparent to-transparent opacity-0 group-hover/art:opacity-100 transition-opacity pointer-events-none"></div>
    </div>
  `;
}

// Toast Notifications
function showToast(message, type = 'info') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'fixed top-20 right-4 z-50 space-y-2 pointer-events-none';
    document.body.appendChild(container);
  }
  const colors = {
    info: 'bg-slate-900 dark:bg-slate-800 text-white border-slate-700',
    success: 'bg-emerald-600 text-white border-emerald-500',
    warning: 'bg-amber-500 text-slate-950 border-amber-400'
  };
  const el = document.createElement('div');
  el.className = `pointer-events-auto px-4 py-2.5 rounded-xl border shadow-lg text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all duration-300 ${colors[type] || colors.info}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.classList.add('opacity-0', 'translate-y-1');
    setTimeout(() => el.remove(), 300);
  }, 3000);
}

// Header Badges Sync
function updateSharedHeaderBadges() {
  const totalItems = sharedState.shoppingLists.reduce((sum, l) => sum + (l.items ? l.items.length : 0), 0);
  const listBadge = document.getElementById('listsBadge');
  if (listBadge) {
    listBadge.textContent = totalItems;
    listBadge.classList.toggle('hidden', totalItems === 0);
  }

  const alertBadge = document.getElementById('alertsBadge');
  if (alertBadge) {
    alertBadge.textContent = sharedState.priceAlerts.length;
    alertBadge.classList.toggle('hidden', sharedState.priceAlerts.length === 0);
  }

  const accLabel = document.getElementById('accountBtnLabel');
  if (accLabel) {
    accLabel.textContent = sharedState.user ? sharedState.user.name.split(' ')[0] : 'Sign In';
  }
}

// Backend Live Status Check
async function checkBackendStatus() {
  const badge = document.getElementById('backendStatusBadge');
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(2000) });
    if (res.ok) {
      isBackendOnline = true;
      if (badge) {
        badge.className = 'inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300';
        badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> REST API Online (:5000)`;
        badge.title = 'Connected to live Node.js Express REST API backend';
      }
      return;
    }
  } catch (e) {
    isBackendOnline = false;
  }
  if (badge) {
    badge.className = 'inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400';
    badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span> Standalone Mode`;
    badge.title = 'Run "npm start" in terminal to connect live REST API';
  }
}

// Theme Controller (Light / Dark Mode)
function initThemeToggle() {
  // Check persisted theme or system preference
  const savedTheme = localStorage.getItem('shopsmart_theme');
  if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }

  const btn = document.getElementById('themeToggleBtn');
  if (btn) {
    btn.addEventListener('click', () => {
      document.documentElement.classList.toggle('dark');
      const isDark = document.documentElement.classList.contains('dark');
      localStorage.setItem('shopsmart_theme', isDark ? 'dark' : 'light');
    });
  }
}

// Mobile Hamburger Navigation Drawer Controller
function initMobileMenu() {
  const toggleBtn = document.getElementById('mobileMenuToggleBtn');
  const drawer = document.getElementById('mobileNavDrawer');
  const closeBtn = document.getElementById('closeMobileNavBtn');
  if (!toggleBtn || !drawer) return;

  function openDrawer() {
    drawer.classList.remove('hidden');
    drawer.setAttribute('aria-hidden', 'false');
    toggleBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('overflow-hidden');
  }

  function closeDrawer() {
    drawer.classList.add('hidden');
    drawer.setAttribute('aria-hidden', 'true');
    toggleBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('overflow-hidden');
  }

  toggleBtn.addEventListener('click', () => {
    if (drawer.classList.contains('hidden')) openDrawer();
    else closeDrawer();
  });

  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);

  drawer.addEventListener('click', (e) => {
    if (e.target === drawer || e.target.closest('[data-close-nav]')) closeDrawer();
  });

  // Accessible ESC key listener
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !drawer.classList.contains('hidden')) {
      closeDrawer();
      toggleBtn.focus();
    }
  });
}

// Shopping Lists Modal Rendering & Event Handlers
function renderSharedListsModal() {
  const body = document.getElementById('listsModalBody');
  if (!body) return;
  if (!sharedState.shoppingLists.length) {
    body.innerHTML = `<p class="text-sm text-slate-500 text-center py-6">No shopping lists yet. Create one above!</p>`;
    return;
  }

  body.innerHTML = sharedState.shoppingLists.map(list => {
    let bestSum = 0;
    let highSum = 0;
    (list.items || []).forEach(item => {
      const p = sharedState.products.find(x => x.id === item.productId);
      if (!p) return;
      const b = getBestStore(p);
      bestSum += b.price + b.shipping;
      highSum += getHighestPrice(p);
    });
    const totalSaved = Math.max(0, highSum - bestSum);

    return `
      <div class="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="font-bold text-base">${list.name} <span class="text-xs font-normal text-slate-400">(${list.items.length} items)</span></h3>
            <p class="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
              Smart Lowest Total: ${formatPriceInline(bestSum)} ${totalSaved > 0 ? `(Saving ${formatCurrency(totalSaved)} vs. highest retail)` : ''}
            </p>
          </div>
          ${sharedState.shoppingLists.length > 1 ? `<button data-delete-list="${list.id}" class="text-xs text-rose-500 hover:underline">Delete List</button>` : ''}
        </div>

        ${list.items.length === 0
          ? `<p class="text-xs text-slate-400 italic">No items in this list yet.</p>`
          : `<div class="space-y-2">
              ${list.items.map(item => {
                const p = sharedState.products.find(x => x.id === item.productId);
                if (!p) return '';
                const b = getBestStore(p);
                return `
                  <div class="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <label class="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                      <input type="checkbox" data-toggle-list-item="${list.id}:${p.id}" ${item.checked ? 'checked' : ''} class="w-4 h-4 accent-brand-600 rounded" />
                      <div class="min-w-0">
                        <div class="text-sm font-semibold truncate ${item.checked ? 'line-through text-slate-400' : ''}">${p.name}</div>
                        <div class="text-xs text-slate-500">Best: <strong>${formatPriceInline(b.price + b.shipping)}</strong> at ${b.name}</div>
                      </div>
                    </label>
                    <button data-remove-list-item="${list.id}:${p.id}" class="text-xs text-slate-400 hover:text-rose-500 px-2 py-1">Remove</button>
                  </div>
                `;
              }).join('')}
            </div>`
        }
      </div>
    `;
  }).join('');
}

function renderSharedAlertsModal() {
  const body = document.getElementById('alertsModalBody');
  if (!body) return;
  if (!sharedState.priceAlerts.length) {
    body.innerHTML = `<p class="text-sm text-slate-500 text-center py-6">No active price alerts. Click the bell icon on any product to track price drops.</p>`;
    return;
  }
  body.innerHTML = sharedState.priceAlerts.map(a => {
    const p = sharedState.products.find(x => x.id === a.productId);
    if (!p) return '';
    const b = getBestStore(p);
    const current = b.price + b.shipping;
    const isHit = current <= a.targetPrice || a.triggered;
    return `
      <div class="rounded-xl border ${isHit ? 'border-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/30' : 'border-slate-200 dark:border-slate-800'} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div class="flex items-center gap-2">
            <span class="font-bold text-sm">${p.name}</span>
            ${isHit ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">PRICE DROPPED!</span>` : ''}
          </div>
          <p class="text-xs text-slate-500 mt-0.5">
            Current Best: <strong>${formatPriceInline(current)}</strong> (${b.name}) • Target: <strong class="text-brand-600">${formatPriceInline(a.targetPrice)}</strong>
          </p>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          ${!isHit ? `<button data-simulate-drop="${a.id}" class="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">Simulate Drop</button>` : ''}
          <button data-remove-alert="${a.id}" class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:text-rose-500">Remove</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderSharedAccountModal() {
  const title = document.getElementById('accountModalTitle');
  const body = document.getElementById('accountModalBody');
  if (!title || !body) return;
  const categories = [...new Set(sharedState.products.map(p => p.category))];

  if (!sharedState.user) {
    title.textContent = 'Sign In / Create Account';
    const pendingRaw = sessionStorage.getItem('shopsmart_pending_redirect');
    let redirectNoticeHtml = '';
    if (pendingRaw) {
      try {
        const pending = JSON.parse(pendingRaw);
        redirectNoticeHtml = `
          <div class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-2.5 mb-3">
            <span class="text-base shrink-0">🔐</span>
            <div>
              <p class="font-bold">Sign In Required to Continue to Store</p>
              <p class="mt-0.5">You will be automatically redirected directly to <strong>${pending.store}</strong> with <strong>"${pending.product}"</strong> pre-searched right after you sign in!</p>
            </div>
          </div>
        `;
      } catch (e) {}
    }
    body.innerHTML = `
      ${redirectNoticeHtml}
      <p class="text-xs text-slate-500 dark:text-slate-400">Save your shopping lists, price alerts, and personalized recommendations across sessions.</p>
      <form id="sharedAuthForm" class="space-y-3">
        <div>
          <label class="text-xs font-semibold block mb-1">Full Name</label>
          <input id="sharedAuthName" type="text" required placeholder="e.g., Ali Hassan" class="w-full px-3.5 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 outline-none focus:ring-2 focus:ring-brand-500" />
        </div>
        <div>
          <label class="text-xs font-semibold block mb-1">Email Address</label>
          <input id="sharedAuthEmail" type="email" required placeholder="ali@university.edu.pk" class="w-full px-3.5 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 outline-none focus:ring-2 focus:ring-brand-500" />
        </div>
        <div>
          <label class="text-xs font-semibold block mb-1">Password</label>
          <input id="sharedAuthPassword" type="password" required minlength="6" placeholder="••••••••" class="w-full px-3.5 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 outline-none focus:ring-2 focus:ring-brand-500" />
        </div>
        <button type="submit" class="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold shadow">Continue Securely</button>
      </form>
    `;
  } else {
    title.textContent = 'My ShopSmart Profile';
    const prefs = sharedState.user.preferredCategories || [];
    body.innerHTML = `
      <div class="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
        <div class="w-11 h-11 rounded-full bg-brand-600 text-white flex items-center justify-center font-extrabold text-lg">
          ${sharedState.user.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <div class="font-bold text-sm">${sharedState.user.name}</div>
          <div class="text-xs text-slate-500">${sharedState.user.email}</div>
        </div>
      </div>
      <div class="space-y-2">
        <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500">Preferred Categories</h3>
        <div class="flex flex-wrap gap-2">
          ${categories.map(cat => {
            const active = prefs.includes(cat);
            return `
              <button data-toggle-shared-pref="${cat}" class="px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                active ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }">
                ${active ? '✓ ' : '+ '}${cat}
              </button>
            `;
          }).join('')}
        </div>
      </div>
      <button id="sharedLogoutBtn" class="w-full py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 text-sm font-bold">Sign Out</button>
    `;
  }
}

// Global Event Delegate for Shared Modals & Actions
function attachSharedEvents() {
  document.addEventListener('click', (e) => {
    // Modal Openers
    if (e.target.closest('#openListsBtn')) {
      renderSharedListsModal();
      const m = document.getElementById('listsModal');
      if (m) m.classList.remove('hidden');
      return;
    }
    if (e.target.closest('#openAlertsBtn')) {
      renderSharedAlertsModal();
      const m = document.getElementById('alertsModal');
      if (m) m.classList.remove('hidden');
      return;
    }
    if (e.target.closest('#accountBtn')) {
      renderSharedAccountModal();
      const m = document.getElementById('accountModal');
      if (m) m.classList.remove('hidden');
      return;
    }

    // Modal Close
    const closeTrigger = e.target.closest('[data-close-modal]');
    if (closeTrigger) {
      const targetId = closeTrigger.dataset.closeModal;
      const el = document.getElementById(targetId);
      if (el) el.classList.add('hidden');
      return;
    }

    // Delete Shopping List
    const delListBtn = e.target.closest('[data-delete-list]');
    if (delListBtn) {
      sharedState.shoppingLists = sharedState.shoppingLists.filter(l => l.id !== delListBtn.dataset.deleteList);
      saveSharedState();
      updateSharedHeaderBadges();
      renderSharedListsModal();
      return;
    }

    // Remove Shopping List Item
    const remItemBtn = e.target.closest('[data-remove-list-item]');
    if (remItemBtn) {
      const [lid, pid] = remItemBtn.dataset.removeListItem.split(':');
      const list = sharedState.shoppingLists.find(l => l.id === lid);
      if (list) {
        list.items = list.items.filter(i => i.productId !== pid);
        saveSharedState();
        updateSharedHeaderBadges();
        renderSharedListsModal();
      }
      return;
    }

    // Remove Alert
    const remAlertBtn = e.target.closest('[data-remove-alert]');
    if (remAlertBtn) {
      sharedState.priceAlerts = sharedState.priceAlerts.filter(a => a.id !== remAlertBtn.dataset.removeAlert);
      saveSharedState();
      updateSharedHeaderBadges();
      renderSharedAlertsModal();
      showToast('Price alert removed.', 'info');
      return;
    }

    // Simulate Drop
    const simDropBtn = e.target.closest('[data-simulate-drop]');
    if (simDropBtn) {
      const alertObj = sharedState.priceAlerts.find(a => a.id === simDropBtn.dataset.simulateDrop);
      if (alertObj) {
        const p = sharedState.products.find(x => x.id === alertObj.productId);
        if (p) {
          const best = getBestStore(p);
          best.price = Math.max(20, alertObj.targetPrice - best.shipping);
          alertObj.triggered = true;
          saveSharedState();
          renderSharedAlertsModal();
          showToast(`Price dropped on ${p.name}! Now ${formatCurrency(alertObj.targetPrice)} at ${best.name}`, 'success');
        }
      }
      return;
    }

    // Toggle Category Preference in Profile
    const prefBtn = e.target.closest('[data-toggle-shared-pref]');
    if (prefBtn && sharedState.user) {
      const cat = prefBtn.dataset.toggleSharedPref;
      const prefs = sharedState.user.preferredCategories || [];
      sharedState.user.preferredCategories = prefs.includes(cat) ? prefs.filter(c => c !== cat) : [...prefs, cat];
      saveSharedState();
      renderSharedAccountModal();
      showToast('Preferences updated!', 'success');
      return;
    }

    // Sign out
    if (e.target.id === 'sharedLogoutBtn') {
      sharedState.user = null;
      saveSharedState();
      updateSharedHeaderBadges();
      renderSharedAccountModal();
      showToast('Signed out safely.', 'info');
    }
  });

  // Delegated Checkbox Toggle
  document.addEventListener('change', (e) => {
    if (e.target.dataset.toggleListItem) {
      const [lid, pid] = e.target.dataset.toggleListItem.split(':');
      const list = sharedState.shoppingLists.find(l => l.id === lid);
      const item = list && list.items.find(i => i.productId === pid);
      if (item) {
        item.checked = e.target.checked;
        saveSharedState();
        renderSharedListsModal();
      }
    }
  });

  // Delegated Shared Auth Submit
  document.addEventListener('submit', (e) => {
    if (e.target.id === 'sharedAuthForm') {
      e.preventDefault();
      const name = document.getElementById('sharedAuthName').value.trim();
      const email = document.getElementById('sharedAuthEmail').value.trim();
      sharedState.user = { name, email, preferredCategories: ['Laptops', 'Home & Eco'] };
      saveSharedState();
      updateSharedHeaderBadges();
      renderSharedAccountModal();

      // Check for pending store checkout redirect saved before login
      const pendingRaw = sessionStorage.getItem('shopsmart_pending_redirect');
      if (pendingRaw) {
        try {
          const pending = JSON.parse(pendingRaw);
          sessionStorage.removeItem('shopsmart_pending_redirect');
          const accountModal = document.getElementById('accountModal');
          if (accountModal) accountModal.classList.add('hidden');
          showToast(`Welcome back, ${name}! Auto-redirecting to ${pending.store} search for "${pending.product}"...`, 'success');
          setTimeout(() => {
            window.open(pending.searchUrl, '_blank', 'noopener,noreferrer');
          }, 800);
        } catch (err) {
          console.warn('Pending redirect error:', err);
          showToast(`Welcome back, ${name}!`, 'success');
        }
      } else {
        showToast(`Welcome back, ${name}!`, 'success');
      }

      if (isBackendOnline) {
        fetch(`${API_BASE}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password: 'SharedSecretPassword#2026' })
        }).catch(err => console.warn(err));
      }
    }

    if (e.target.id === 'createListForm') {
      e.preventDefault();
      const input = document.getElementById('newListNameInput');
      if (!input) return;
      const name = input.value.trim();
      if (!name) return;
      sharedState.shoppingLists.unshift({ id: 'list-' + Date.now(), name, items: [] });
      input.value = '';
      saveSharedState();
      updateSharedHeaderBadges();
      renderSharedListsModal();
      showToast(`Created shopping list "${name}"`, 'success');
    }
  });

  // Global ESC key to close any modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      ['listsModal', 'alertsModal', 'accountModal', 'checkoutModal', 'compareModal', 'productModal'].forEach(id => {
        const m = document.getElementById(id);
        if (m) m.classList.add('hidden');
      });
    }
  });
}

// ==================== AMAZON MARKETPLACE CATALOG IMPORT ====================
// Loads amazon_products_clean.json (~3,000 listings) through shopsmart-catalog.js
// and appends every normalized product to the live catalog. Pages listen for the
// 'shopsmart:catalog-ready' event and re-render their grids when it fires.
function loadAmazonCatalog() {
  if (typeof ShopSmartCatalog === 'undefined' || typeof ShopSmartCatalog.loadInto !== 'function') {
    return;
  }
  ShopSmartCatalog.loadInto([SHOP_PRODUCTS, sharedState.products]).then(added => {
    if (added.length) {
      console.log(`[ShopSmart] Imported ${added.length} Amazon products (catalog total: ${SHOP_PRODUCTS.length}).`);
    }
    // Always notify pages: admin edits/deletes are applied even when no new
    // Amazon products were added.
    document.dispatchEvent(new CustomEvent('shopsmart:catalog-ready', {
      detail: { added: added.length, total: SHOP_PRODUCTS.length }
    }));
  });
}

// ==================== SELLER PRODUCTS IMPORT ====================
// Pulls products uploaded by any seller (from the REST API) into the shared
// catalog so Categories, Deals, Compare and 404 pages show and filter them.
function loadSellerProductsFromApi() {
  return fetch(`${API_BASE}/products?source=seller`)
    .then(res => (res.ok ? res.json() : null))
    .then(result => {
      if (!result || !Array.isArray(result.data)) return;
      const added = [];
      result.data.forEach(p => {
        if (!p || !p.id) return;
        const exists = SHOP_PRODUCTS.some(x => x.id === p.id);
        if (exists) return;
        SHOP_PRODUCTS.push(p);
        if (!sharedState.products.some(x => x.id === p.id)) sharedState.products.push(p);
        added.push(p);
      });
      if (!added.length) return;
      document.dispatchEvent(new CustomEvent('shopsmart:catalog-ready', {
        detail: { added: added.length, total: SHOP_PRODUCTS.length, source: 'seller' }
      }));
    })
    .catch(err => console.warn('Could not load seller products:', err));
}

// Global Shared Initialization
document.addEventListener('DOMContentLoaded', () => {
  loadSharedState();
  initThemeToggle();
  initMobileMenu();
  updateSharedHeaderBadges();
  attachSharedEvents();
  checkBackendStatus().then(() => {
    if (isBackendOnline) loadSellerProductsFromApi();
  });
  setInterval(checkBackendStatus, 15000);
  loadAmazonCatalog();
});
