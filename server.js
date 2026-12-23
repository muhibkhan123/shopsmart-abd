/**
 * ============================================================================
 * ShopSmart — Intelligent Price Comparison & Smart Shopping REST API Backend
 * ============================================================================
 * Stack: Node.js + Express.js
 * Architecture: RESTful, Stateless Authentication, Multi-Store Aggregator,
 *               Weighted Scoring Recommendation Engine, Real-time Price Tracking
 * 
 * Run Server:
 *   npm start        (or: node server.js)
 *   npm run dev      (hot-reload via node --watch server.js)
 *
 * Base URL:
 *   http://localhost:5000/api
 * ============================================================================
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const { normalizeProducts } = require('./shopsmart-catalog');

const app = express();
const PORT = process.env.PORT || 5000;

// ==================== 1. MIDDLEWARE ====================
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '8mb' }));

// Keep server data files private (marketplace users, admin settings, activity log)
app.use(['/data', '/data/*'], (req, res) => {
  res.status(403).json({ error: 'Forbidden' });
});
app.get(['/server.js', '/package.json', '/package-lock.json'], (req, res) => {
  res.status(403).json({ error: 'Forbidden' });
});

// Serve frontend HTML if accessed directly via browser
app.use(express.static(path.join(__dirname)));

// Request logger for easy debugging during FYP defense
app.use((req, res, next) => {
  const timestamp = new Date().toISOString().split('T')[1].slice(0, 8);
  console.log(`[${timestamp}] ${req.method} ${req.originalUrl}`);
  next();
});

// ==================== 2. IN-MEMORY DATA STORE (CURATED + AMAZON CATALOG) ====================
// Production note: Replace with MongoDB (Mongoose) or MySQL (mysql2) as detailed in docs.
const curatedProducts = [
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

// 3,000+ Amazon marketplace listings from amazon_products_clean.json, normalized
// into the same schema and auto-classified into search categories.
const amazonCatalog = normalizeProducts(require('./amazon_products_clean.json'));
const products = [...curatedProducts, ...amazonCatalog];

// ==================== 2b. MARKETPLACE PERSISTENCE (USERS, STORES, SELLER PRODUCTS) ====================
// Seller data is saved to data/marketplace.json so stores and products survive a server restart.
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'marketplace.json');
const UPLOAD_DIR = path.join(__dirname, 'uploads');

function loadMarketplaceData() {
  try {
    if (!fs.existsSync(DATA_FILE)) return { users: [], stores: [], sellerProducts: [] };
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      stores: Array.isArray(parsed.stores) ? parsed.stores : [],
      sellerProducts: Array.isArray(parsed.sellerProducts) ? parsed.sellerProducts : []
    };
  } catch (err) {
    console.warn('Could not read marketplace data, starting fresh:', err.message);
    return { users: [], stores: [], sellerProducts: [] };
  }
}

const marketplace = loadMarketplaceData();
const users = marketplace.users;
const stores = marketplace.stores;
const sellerProducts = marketplace.sellerProducts;

function saveMarketplace() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify({ users, stores, sellerProducts }, null, 2));
  } catch (err) {
    console.warn('Could not save marketplace data:', err.message);
  }
}

// Seller-added products are part of the public catalog
sellerProducts.forEach(p => {
  if (p && p.id && !products.some(existing => existing.id === p.id)) products.push(p);
});

// ==================== 2c. ADMIN CATALOG CHANGES (ADD / EDIT / DELETE PRODUCTS) ====================
// Admin product changes are saved to data/catalog-changes.json and applied on top of
// the built-in curated + Amazon catalog. The same file is served to the browser
// (GET /api/catalog-changes) so public pages show the admin's edits too.
const CATALOG_FILE = path.join(DATA_DIR, 'catalog-changes.json');

function defaultCatalogChanges() {
  return { added: [], edits: {}, deleted: [], updatedAt: null };
}

function loadCatalogChanges() {
  try {
    if (!fs.existsSync(CATALOG_FILE)) return defaultCatalogChanges();
    const parsed = JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8'));
    return {
      added: Array.isArray(parsed.added) ? parsed.added.filter(p => p && p.id) : [],
      edits: parsed.edits && typeof parsed.edits === 'object' && !Array.isArray(parsed.edits) ? parsed.edits : {},
      deleted: Array.isArray(parsed.deleted) ? parsed.deleted.map(String) : [],
      updatedAt: parsed.updatedAt || null
    };
  } catch (err) {
    console.warn('Could not read catalog changes, starting fresh:', err.message);
    return defaultCatalogChanges();
  }
}

const catalogChanges = loadCatalogChanges();

function saveCatalogChanges() {
  catalogChanges.updatedAt = new Date().toISOString();
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(CATALOG_FILE, JSON.stringify(catalogChanges, null, 2));
  } catch (err) {
    console.warn('Could not save catalog changes:', err.message);
  }
}

function applyCatalogChangesToProducts() {
  const deleted = new Set(catalogChanges.deleted);
  for (let i = products.length - 1; i >= 0; i--) {
    if (deleted.has(products[i].id)) products.splice(i, 1);
  }
  Object.keys(catalogChanges.edits).forEach(id => {
    const patch = catalogChanges.edits[id];
    const idx = products.findIndex(p => p.id === id);
    if (idx !== -1 && patch && typeof patch === 'object') {
      products[idx] = Object.assign({}, products[idx], patch, { id: id });
    }
  });
  catalogChanges.added.slice().reverse().forEach(p => {
    if (!p || !p.id || deleted.has(p.id)) return;
    if (!products.some(x => x.id === p.id)) products.unshift(p);
  });
}

applyCatalogChangesToProducts();
const curatedProductIds = new Set(curatedProducts.map(p => p.id));

// Persistent state stores for session
const shoppingLists = [
  { id: 'list-default', name: 'My Wishlist', items: [{ productId: 'p1', checked: false }] }
];
const priceAlerts = [
  { id: 'alert-1', productId: 'p2', targetPrice: 1120, triggered: false }
];

// ==================== 3. HELPER FUNCTIONS ====================
function getBestStore(product) {
  const inStockStores = product.stores.filter(s => s.inStock);
  const pool = inStockStores.length ? inStockStores : product.stores;
  return pool.reduce((best, cur) => ((cur.price + cur.shipping) < (best.price + best.shipping) ? cur : best), pool[0]);
}

function getHighestPrice(product) {
  return Math.max(...product.stores.map(s => s.price + s.shipping));
}

function getSavings(product) {
  const best = getBestStore(product);
  const high = getHighestPrice(product);
  return Math.max(0, high - (best.price + best.shipping));
}

function getAverageRating(product) {
  // Amazon marketplace listings ship a rating without individual review rows
  if (!product.reviews || !product.reviews.length) return Number(product.rating) || 0;
  const total = product.reviews.reduce((sum, r) => sum + r.rating, 0);
  return Number((total / product.reviews.length).toFixed(1));
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function generateToken(user) {
  const payload = Buffer.from(JSON.stringify({ id: user.id, email: user.email, time: Date.now() })).toString('base64');
  const signature = crypto.createHmac('sha256', process.env.JWT_SECRET || 'shopsmart_secret').update(payload).digest('hex');
  return `${payload}.${signature}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const payload = parts[0];
  const signature = parts[1];
  const expected = crypto.createHmac('sha256', process.env.JWT_SECRET || 'shopsmart_secret').update(payload).digest('hex');
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64').toString('utf8'));
    return users.find(u => u.id === data.id) || null;
  } catch (err) {
    return null;
  }
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const user = verifyToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Please sign in first to manage your store.' });
  }
  req.user = user;
  next();
}

function cleanText(value, maxLen) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/[<>"'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

// ==================== 4. API ROUTES ====================

// ==================== 4. HTML PAGE ROUTING (Clean URLs) ====================
app.get(['/', '/index', '/index.html'], (req, res) => {
  if (req.accepts('html')) {
    return res.sendFile(path.join(__dirname, 'index.html'));
  }
  res.json({ project: 'ShopSmart REST API', version: '1.0.0', docs: '/api/health' });
});

app.get(['/categories', '/categories.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'categories.html'));
});

app.get(['/deals', '/deals.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'deals.html'));
});

app.get(['/compare', '/compare.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'compare.html'));
});

app.get(['/about', '/about.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'about.html'));
});

app.get(['/seller', '/seller.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'seller.html'));
});

app.get(['/404', '/404.html'], (req, res) => {
  res.status(404).sendFile(path.join(__dirname, '404.html'));
});

// API Info Directory
app.get('/api', (req, res) => {
  res.json({
    project: 'ShopSmart REST API Backend',
    version: '1.0.0',
    status: 'Running',
    docs: '/api/health',
    endpoints: {
      health: 'GET /api/health',
      products: 'GET /api/products',
      singleProduct: 'GET /api/products/:id',
      reviews: 'POST /api/products/:id/reviews',
      recommendations: 'POST /api/recommendations',
      register: 'POST /api/auth/register',
      login: 'POST /api/auth/login',
      lists: 'GET, POST, DELETE /api/lists',
      alerts: 'GET, POST, DELETE /api/alerts',
      categories: 'GET /api/categories',
      brands: 'GET /api/brands',
      stores: 'GET /api/stores, GET /api/stores/:id',
      myStore: 'GET, POST, PUT /api/stores/me (auth)',
      myProducts: 'GET, POST /api/stores/me/products (auth), DELETE /api/stores/me/products/:productId (auth)',
      ads: 'GET, POST /api/ads (admin panel ad settings)'
    }
  });
});

// 1. Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    service: 'ShopSmart REST API',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    totalProducts: products.length,
    totalUsers: users.length
  });
});

// 2. Categories & Brands metadata
app.get('/api/categories', (req, res) => {
  const categories = ['All', ...new Set(products.map(p => p.category))];
  res.json({ count: categories.length, data: categories });
});

app.get('/api/brands', (req, res) => {
  const brands = [...new Set(products.map(p => p.brand))].sort();
  res.json({ count: brands.length, data: brands });
});

// 3. Products list with Search, Filtering, and Unbiased Sorting
app.get('/api/products', (req, res) => {
  const { q, category, brand, store, maxPrice, minRating, eco, inStock, niche, sort, source } = req.query;

  let results = products.filter(p => {
    const best = getBestStore(p);
    const bestTotal = best.price + best.shipping;
    const avgRating = getAverageRating(p);
    const hasStock = p.stores.some(s => s.inStock);
    const hasNiche = p.stores.some(s => s.niche && s.inStock);

    // Free text query search (name, brand, category, eco note, specs, details, store names)
    if (q) {
      const specText = p.specs ? Object.values(p.specs).join(' ') : '';
      const detailsText = Array.isArray(p.details) ? p.details.join(' ') : '';
      const storeText = Array.isArray(p.stores) ? p.stores.map(s => s.name).join(' ') : '';
      const hay = `${p.name} ${p.brand} ${p.category} ${p.ecoNote || ''} ${specText} ${detailsText} ${storeText}`.toLowerCase();
      if (!hay.includes(q.toLowerCase().trim())) return false;
    }
    // Only seller-uploaded products (used by category, deals and compare pages)
    if (source === 'seller' && !p.storeId) return false;
    // Category filter
    if (category && category !== 'All' && p.category.toLowerCase() !== category.toLowerCase()) {
      return false;
    }
    // Store filter (each product is assigned to one of the six partner stores)
    if (store && store !== 'All' && String(p.sourceStore || '').toLowerCase() !== store.toLowerCase()) {
      return false;
    }
    // Brand filter
    if (brand && p.brand.toLowerCase() !== brand.toLowerCase()) {
      return false;
    }
    // Max price filter (lowest total cost)
    if (maxPrice && bestTotal > Number(maxPrice)) {
      return false;
    }
    // Minimum rating filter
    if (minRating && avgRating < Number(minRating)) {
      return false;
    }
    // Eco-friendly filter
    if (eco === 'true' && !p.ecoFriendly) {
      return false;
    }
    // Stock filter
    if (inStock === 'true' && !hasStock) {
      return false;
    }
    // Small / Niche store filter
    if (niche === 'true' && !hasNiche) {
      return false;
    }
    return true;
  });

  // Zero-sponsored unbiased sorting
  if (sort === 'price-asc') {
    results.sort((a, b) => (getBestStore(a).price + getBestStore(a).shipping) - (getBestStore(b).price + getBestStore(b).shipping));
  } else if (sort === 'price-desc') {
    results.sort((a, b) => (getBestStore(b).price + getBestStore(b).shipping) - (getBestStore(a).price + getBestStore(a).shipping));
  } else if (sort === 'rating-desc') {
    results.sort((a, b) => getAverageRating(b) - getAverageRating(a));
  } else if (sort === 'savings-desc') {
    results.sort((a, b) => getSavings(b) - getSavings(a));
  } else {
    // Default: popularity / relevance
    results.sort((a, b) => b.popularity - a.popularity);
  }

  // Enrich results with best price & savings for frontend consumption
  const enriched = results.map(p => {
    const best = getBestStore(p);
    return {
      ...p,
      bestPrice: best.price + best.shipping,
      bestStore: best.name,
      averageRating: getAverageRating(p),
      highestPrice: getHighestPrice(p),
      maxSavings: getSavings(p)
    };
  });

  res.json({
    count: enriched.length,
    totalCatalog: products.length,
    data: enriched
  });
});

// 4. Single Product with Multi-Store Real-Time Price Comparison
app.get('/api/products/:id', (req, res) => {
  const product = products.find(p => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found', id: req.params.id });
  }

  const best = getBestStore(product);
  const sortedStores = [...product.stores].sort((a, b) => (a.price + a.shipping) - (b.price + b.shipping));

  res.json({
    ...product,
    bestPrice: best.price + best.shipping,
    bestStore: best.name,
    highestPrice: getHighestPrice(product),
    maxSavings: getSavings(product),
    averageRating: getAverageRating(product),
    stores: sortedStores
  });
});

// 5. Submit Verified User Review
app.post('/api/products/:id/reviews', (req, res) => {
  const product = products.find(p => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const { user, rating, comment } = req.body;
  if (!user || rating === undefined || !comment) {
    return res.status(400).json({ error: 'user, rating (1-5), and comment are required fields.' });
  }

  const numericRating = Math.min(5, Math.max(1, Number(rating)));
  const newReview = {
    user: String(user).trim(),
    rating: numericRating,
    verified: true,
    date: new Date().toISOString().split('T')[0],
    comment: String(comment).trim()
  };

  product.reviews.unshift(newReview);

  res.status(201).json({
    message: 'Verified review submitted successfully',
    productId: product.id,
    newAverageRating: getAverageRating(product),
    review: newReview
  });
});

// 6. Personalized Weighted Recommendation Engine
app.post('/api/recommendations', (req, res) => {
  const { preferredCategories = [], browsingHistory = [] } = req.body;
  const categoryWeights = {};
  const brandWeights = {};

  // User preference weighting (highest signal)
  preferredCategories.forEach(cat => {
    categoryWeights[cat] = (categoryWeights[cat] || 0) + 5;
  });

  // Browsing history weighting with recency decay
  browsingHistory.forEach((pid, idx) => {
    const prod = products.find(p => p.id === pid);
    if (prod) {
      const decay = Math.max(1, 5 - idx);
      categoryWeights[prod.category] = (categoryWeights[prod.category] || 0) + decay;
      brandWeights[prod.brand] = (brandWeights[prod.brand] || 0) + decay;
    }
  });

  const scored = products.map(p => {
    let score = (p.popularity * 0.1) + (getAverageRating(p) * 2);
    let reason = 'Top Rated Deal';

    if (categoryWeights[p.category]) {
      score += categoryWeights[p.category] * 6;
      reason = `Matches your ${p.category} interest`;
    }
    if (brandWeights[p.brand]) {
      score += brandWeights[p.brand] * 4;
      reason = `Because you viewed ${p.brand}`;
    }
    if (p.ecoFriendly && Object.keys(categoryWeights).length === 0) {
      score += 3;
      reason = 'Sustainable & High Savings';
    }

    const best = getBestStore(p);
    return {
      product: {
        ...p,
        bestPrice: best.price + best.shipping,
        bestStore: best.name,
        averageRating: getAverageRating(p),
        maxSavings: getSavings(p)
      },
      score,
      reason
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const recommendations = scored.slice(0, 4);

  res.json({
    count: recommendations.length,
    hasSignals: Object.keys(categoryWeights).length > 0 || browsingHistory.length > 0,
    recommendations
  });
});

// 7. Authentication (Register & Login)
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, preferredCategories = [] } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email, and password are required.' });
  }

  const normalizedEmail = email.toLowerCase().trim();
  if (users.some(u => u.email === normalizedEmail)) {
    return res.status(409).json({ error: 'Email address is already registered.' });
  }

  const newUser = {
    id: 'u-' + Date.now(),
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    preferredCategories: Array.isArray(preferredCategories) ? preferredCategories : [],
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  saveMarketplace();
  const token = generateToken(newUser);

  res.status(201).json({
    message: 'User registered successfully',
    token,
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      preferredCategories: newUser.preferredCategories
    }
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required.' });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const user = users.find(u => u.email === normalizedEmail && u.passwordHash === hashPassword(password));

  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = generateToken(user);
  res.json({
    message: 'Authentication successful',
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      preferredCategories: user.preferredCategories
    }
  });
});

// 7b. Seller Stores & Product Uploads (login required for owner actions)
function saveUploadedImage(imageData) {
  const match = /^data:image\/(png|jpe?g|gif|webp);base64,(.+)$/i.exec(imageData);
  if (!match) return null;
  const extMap = { png: 'png', jpg: 'jpg', jpeg: 'jpg', gif: 'gif', webp: 'webp' };
  const ext = extMap[match[1].toLowerCase()];
  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const filename = 'product-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), Buffer.from(match[2], 'base64'));
  return filename;
}

function removeUploadedImage(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return;
  const match = /\/uploads\/([A-Za-z0-9._-]+)$/.exec(imageUrl);
  if (!match) return;
  const filePath = path.join(UPLOAD_DIR, match[1]);
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch (err) {
    console.warn('Could not remove uploaded image:', err.message);
  }
}

function publicStore(store) {
  return {
    id: store.id,
    name: store.name,
    description: store.description || '',
    location: store.location || '',
    ownerName: store.ownerName || '',
    createdAt: store.createdAt,
    productCount: sellerProducts.filter(p => p.storeId === store.id).length
  };
}

function enrichStoreProduct(p) {
  const best = getBestStore(p);
  return {
    ...p,
    bestPrice: best.price + best.shipping,
    bestStore: best.name,
    averageRating: getAverageRating(p),
    highestPrice: getHighestPrice(p),
    maxSavings: getSavings(p)
  };
}

// Public list of all seller stores
app.get('/api/stores', (req, res) => {
  const data = stores.map(publicStore);
  res.json({ count: data.length, data });
});

// Logged-in seller's own store
app.get('/api/stores/me', requireAuth, (req, res) => {
  const store = stores.find(s => s.ownerId === req.user.id) || null;
  res.json({ data: store ? publicStore(store) : null });
});

// Create a store (one store per account)
app.post('/api/stores', requireAuth, (req, res) => {
  const existing = stores.find(s => s.ownerId === req.user.id);
  if (existing) {
    return res.status(409).json({ error: 'You already have a store.', data: publicStore(existing) });
  }

  const name = cleanText(req.body.name, 60);
  if (!name) return res.status(400).json({ error: 'Store name is required.' });

  const store = {
    id: 'store-' + Date.now(),
    ownerId: req.user.id,
    ownerName: req.user.name,
    name,
    description: cleanText(req.body.description, 300),
    location: cleanText(req.body.location, 80),
    createdAt: new Date().toISOString()
  };
  stores.push(store);
  saveMarketplace();
  res.status(201).json({ message: 'Store created successfully', data: publicStore(store) });
});

// Update own store details
app.put('/api/stores/me', requireAuth, (req, res) => {
  const store = stores.find(s => s.ownerId === req.user.id);
  if (!store) return res.status(404).json({ error: 'Store not found. Create your store first.' });

  const name = cleanText(req.body.name, 60) || store.name;
  store.name = name;
  if (req.body.description !== undefined) store.description = cleanText(req.body.description, 300);
  if (req.body.location !== undefined) store.location = cleanText(req.body.location, 80);

  // Keep the store name shown on existing products in sync
  sellerProducts.filter(p => p.storeId === store.id).forEach(p => {
    p.stores = p.stores.map(s => ({ ...s, name: store.name }));
    if (p.specs && p.specs.Store) p.specs.Store = store.name;
  });
  saveMarketplace();
  res.json({ message: 'Store updated', data: publicStore(store) });
});

// Logged-in seller's products
app.get('/api/stores/me/products', requireAuth, (req, res) => {
  const store = stores.find(s => s.ownerId === req.user.id);
  if (!store) return res.json({ count: 0, data: [] });
  const data = sellerProducts.filter(p => p.storeId === store.id).map(enrichStoreProduct);
  res.json({ count: data.length, data });
});

// Add a product with either an uploaded picture (base64 data URL) or a picture link
app.post('/api/stores/me/products', requireAuth, (req, res) => {
  const store = stores.find(s => s.ownerId === req.user.id);
  if (!store) return res.status(404).json({ error: 'Create your store first.' });

  const name = cleanText(req.body.name, 140);
  const brand = cleanText(req.body.brand, 60);
  const category = cleanText(req.body.category, 60) || 'General';
  const description = cleanText(req.body.description, 600);
  const price = Number(req.body.price);
  const shipping = req.body.shipping === undefined || req.body.shipping === '' ? 0 : Number(req.body.shipping);
  const stock = req.body.stock === undefined || req.body.stock === '' ? 1 : Math.floor(Number(req.body.stock));
  const imageUrl = String(req.body.imageUrl || '').trim();
  const imageData = String(req.body.imageData || '').trim();

  if (!name || !brand) return res.status(400).json({ error: 'Product name and brand are required.' });
  if (!Number.isFinite(price) || price <= 0) return res.status(400).json({ error: 'Enter a valid price greater than 0.' });
  if (!Number.isFinite(shipping) || shipping < 0) return res.status(400).json({ error: 'Shipping must be 0 or more.' });
  if (!Number.isFinite(stock) || stock < 0) return res.status(400).json({ error: 'Stock must be 0 or more.' });

  let image = '';
  if (imageData) {
    if (!/^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(imageData)) {
      return res.status(400).json({ error: 'Uploaded picture must be a PNG, JPG, GIF or WebP image.' });
    }
    if (imageData.length > 2800000) {
      return res.status(400).json({ error: 'Picture is too large. Choose a smaller image.' });
    }
    let savedFile;
    try {
      savedFile = saveUploadedImage(imageData);
    } catch (err) {
      return res.status(500).json({ error: 'Could not save the uploaded picture on the server.' });
    }
    if (!savedFile) {
      return res.status(400).json({ error: 'Uploaded picture must be a PNG, JPG, GIF or WebP image.' });
    }
    image = req.protocol + '://' + req.get('host') + '/uploads/' + savedFile;
  } else if (imageUrl) {
    if (!/^https?:\/\/\S+$/i.test(imageUrl) || imageUrl.length > 1500) {
      return res.status(400).json({ error: 'Picture link must start with http:// or https://' });
    }
    image = imageUrl;
  } else {
    return res.status(400).json({ error: 'Add a product picture: upload an image or paste a picture link.' });
  }

  const product = {
    id: 'seller-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    name,
    brand,
    category,
    artwork: 'home',
    image,
    color: '#4f46e5',
    popularity: 60,
    ecoFriendly: Boolean(req.body.ecoFriendly),
    ecoNote: description.slice(0, 240),
    rating: 0,
    specs: {
      Brand: brand,
      Store: store.name,
      Seller: req.user.name,
      Availability: stock > 0 ? 'In Stock' : 'Out of Stock'
    },
    details: description ? [description] : [],
    priceHistory: [price, price, price, price, price, price],
    stores: [
      { name: store.name, price, shipping, inStock: stock > 0, niche: true, url: 'seller.html?store=' + store.id }
    ],
    reviews: [],
    storeId: store.id,
    sellerId: req.user.id,
    stock,
    createdAt: new Date().toISOString()
  };

  sellerProducts.unshift(product);
  products.unshift(product);
  saveMarketplace();
  res.status(201).json({ message: 'Product added to your store', data: product });
});

// Delete own product
app.delete('/api/stores/me/products/:productId', requireAuth, (req, res) => {
  const store = stores.find(s => s.ownerId === req.user.id);
  if (!store) return res.status(404).json({ error: 'Store not found.' });

  const index = sellerProducts.findIndex(p => p.id === req.params.productId && p.storeId === store.id);
  if (index === -1) return res.status(404).json({ error: 'Product not found in your store.' });

  const removed = sellerProducts.splice(index, 1)[0];
  removeUploadedImage(removed.image);
  const productIndex = products.findIndex(p => p.id === removed.id);
  if (productIndex !== -1) products.splice(productIndex, 1);
  saveMarketplace();
  res.json({ message: 'Product removed from your store', data: removed });
});

// Public store page data (defined after /me routes so "me" is not treated as an id)
app.get('/api/stores/:id', (req, res) => {
  const store = stores.find(s => s.id === req.params.id);
  if (!store) return res.status(404).json({ error: 'Store not found' });
  const storeProducts = sellerProducts.filter(p => p.storeId === store.id).map(enrichStoreProduct);
  res.json({ store: publicStore(store), count: storeProducts.length, products: storeProducts });
});

// 8. Shopping Lists Management
app.get('/api/lists', (req, res) => {
  res.json({ count: shoppingLists.length, data: shoppingLists });
});

app.post('/api/lists', (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'List name is required.' });
  }

  const newList = {
    id: 'list-' + Date.now(),
    name: name.trim(),
    items: []
  };
  shoppingLists.unshift(newList);

  res.status(201).json({ message: 'Shopping list created', data: newList });
});

app.delete('/api/lists/:id', (req, res) => {
  const index = shoppingLists.findIndex(l => l.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'List not found' });
  }
  const deleted = shoppingLists.splice(index, 1)[0];
  res.json({ message: 'List deleted', data: deleted });
});

app.post('/api/lists/:id/items', (req, res) => {
  const list = shoppingLists.find(l => l.id === req.params.id);
  if (!list) return res.status(404).json({ error: 'List not found' });

  const { productId } = req.body;
  if (!productId) return res.status(400).json({ error: 'productId is required.' });

  if (list.items.some(i => i.productId === productId)) {
    return res.status(409).json({ message: 'Item already in list', data: list });
  }

  list.items.push({ productId, checked: false });
  res.status(201).json({ message: 'Item added to list', data: list });
});

app.put('/api/lists/:id/items/:productId', (req, res) => {
  const list = shoppingLists.find(l => l.id === req.params.id);
  if (!list) return res.status(404).json({ error: 'List not found' });

  const item = list.items.find(i => i.productId === req.params.productId);
  if (!item) return res.status(404).json({ error: 'Item not in list' });

  if (req.body.checked !== undefined) {
    item.checked = Boolean(req.body.checked);
  }
  res.json({ message: 'Item updated', item, list });
});

app.delete('/api/lists/:id/items/:productId', (req, res) => {
  const list = shoppingLists.find(l => l.id === req.params.id);
  if (!list) return res.status(404).json({ error: 'List not found' });

  list.items = list.items.filter(i => i.productId !== req.params.productId);
  res.json({ message: 'Item removed from list', data: list });
});

// 9. Price Alerts Management
app.get('/api/alerts', (req, res) => {
  res.json({ count: priceAlerts.length, data: priceAlerts });
});

app.post('/api/alerts', (req, res) => {
  const { productId, targetPrice } = req.body;
  if (!productId || targetPrice === undefined) {
    return res.status(400).json({ error: 'productId and targetPrice are required.' });
  }

  const existing = priceAlerts.find(a => a.productId === productId);
  if (existing) {
    existing.targetPrice = Number(targetPrice);
    return res.json({ message: 'Alert updated', data: existing });
  }

  const newAlert = {
    id: 'alert-' + Date.now(),
    productId,
    targetPrice: Number(targetPrice),
    triggered: false,
    createdAt: new Date().toISOString()
  };
  priceAlerts.push(newAlert);

  res.status(201).json({ message: 'Price alert created', data: newAlert });
});

app.delete('/api/alerts/:id', (req, res) => {
  const index = priceAlerts.findIndex(a => a.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Alert not found' });
  }
  const deleted = priceAlerts.splice(index, 1)[0];
  res.json({ message: 'Price alert removed', data: deleted });
});

// Simulate price drop for FYP demo
app.post('/api/alerts/:id/simulate', (req, res) => {
  const alert = priceAlerts.find(a => a.id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'Alert not found' });

  const product = products.find(p => p.id === alert.productId);
  if (product) {
    const best = getBestStore(product);
    best.price = Math.max(20, alert.targetPrice - best.shipping);
    alert.triggered = true;
  }
  res.json({ message: 'Price drop simulated', alert, product });
});

// ==================== 4b. ADS SETTINGS (ADMIN PANEL) ====================
// Ad settings are saved to data/ads-config.json so every visitor sees the same ads.
const ADS_FILE = path.join(DATA_DIR, 'ads-config.json');
const AD_SLOT_KEYS = ['top', 'grid', 'inline', 'sidebar', 'footer'];

function defaultAdsConfig() {
  const slots = {};
  AD_SLOT_KEYS.forEach(key => { slots[key] = { enabled: true, unitId: '', customHtml: '' }; });
  return { enabled: false, adsenseClient: '', slots };
}

function sanitizeAdsConfig(input) {
  const raw = input && typeof input === 'object' ? input : {};
  const slots = {};
  AD_SLOT_KEYS.forEach(key => {
    const s = raw.slots && raw.slots[key] && typeof raw.slots[key] === 'object' ? raw.slots[key] : {};
    slots[key] = {
      enabled: s.enabled !== false,
      unitId: String(s.unitId || '').replace(/[^0-9]/g, '').slice(0, 20),
      customHtml: String(s.customHtml || '').slice(0, 5000)
    };
  });
  return {
    enabled: raw.enabled === true,
    adsenseClient: String(raw.adsenseClient || '').trim().slice(0, 40),
    slots,
    updatedAt: new Date().toISOString()
  };
}

function loadAdsConfig() {
  try {
    if (!fs.existsSync(ADS_FILE)) return defaultAdsConfig();
    return sanitizeAdsConfig(JSON.parse(fs.readFileSync(ADS_FILE, 'utf8')));
  } catch (err) {
    console.warn('Could not read ads config, using defaults:', err.message);
    return defaultAdsConfig();
  }
}

let adsConfig = loadAdsConfig();

function saveAdsConfig() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(ADS_FILE, JSON.stringify(adsConfig, null, 2));
  } catch (err) {
    console.warn('Could not save ads config:', err.message);
  }
}

// Public: every page reads the active ad settings
app.get('/api/ads', (req, res) => {
  res.json({ data: adsConfig });
});

// Admin panel: save new ad settings (admin login required)
app.post('/api/ads', requireAdmin, (req, res) => {
  adsConfig = sanitizeAdsConfig(req.body);
  saveAdsConfig();
  logActivity('Updated ads settings', adsConfig.enabled ? 'Ads turned ON' : 'Ads turned OFF');
  res.json({ message: 'Ad settings saved', data: adsConfig });
});

// ==================== 4c. FULL ADMIN PANEL (LOGIN + PROJECT MANAGEMENT) ====================
// Login: username + password (defaults: superadmin / admin@12345, can be changed in .env
// with ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_TOKEN_SECRET).
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'superadmin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin@12345';
const ADMIN_SECRET = process.env.ADMIN_TOKEN_SECRET || process.env.JWT_SECRET || 'shopsmart_secret';
const ADMIN_TOKEN_TTL_MS = 8 * 60 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_BLOCK_MS = 5 * 60 * 1000;
const loginAttempts = new Map();

function equalsSecret(value, expected) {
  const a = crypto.createHash('sha256').update(String(value === undefined || value === null ? '' : value)).digest();
  const b = crypto.createHash('sha256').update(String(expected)).digest();
  return crypto.timingSafeEqual(a, b);
}

function signAdminToken() {
  const payload = Buffer.from(JSON.stringify({
    role: 'admin',
    username: ADMIN_USERNAME,
    exp: Date.now() + ADMIN_TOKEN_TTL_MS
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', ADMIN_SECRET).update(payload).digest('hex');
  return payload + '.' + signature;
}

function verifyAdminToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const expected = crypto.createHmac('sha256', ADMIN_SECRET).update(parts[0]).digest('hex');
  const a = Buffer.from(parts[1]);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    if (data.role !== 'admin' || !data.exp || data.exp < Date.now()) return null;
    return data;
  } catch (err) {
    return null;
  }
}

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const session = verifyAdminToken(token);
  if (!session) return res.status(401).json({ error: 'Admin login required.' });
  req.admin = session;
  next();
}

// Activity log (data/activity.json)
const ACTIVITY_FILE = path.join(DATA_DIR, 'activity.json');
let activityLog = [];
try {
  if (fs.existsSync(ACTIVITY_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(ACTIVITY_FILE, 'utf8'));
    if (Array.isArray(parsed)) activityLog = parsed.slice(0, 200);
  }
} catch (err) {
  console.warn('Could not read activity log:', err.message);
}

function logActivity(action, detail) {
  activityLog.unshift({ time: new Date().toISOString(), action: String(action), detail: String(detail || '').slice(0, 200) });
  if (activityLog.length > 200) activityLog.length = 200;
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(ACTIVITY_FILE, JSON.stringify(activityLog, null, 2));
  } catch (err) {
    console.warn('Could not save activity log:', err.message);
  }
}

// Site settings (data/settings.json)
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const DEFAULT_SITE_SETTINGS = {
  siteName: 'ShopSmart',
  tagline: 'Compare prices. Shop smarter.',
  announcementEnabled: false,
  announcementText: '',
  announcementLink: '',
  supportEmail: '',
  supportPhone: ''
};

function sanitizeSiteSettings(input) {
  const raw = input && typeof input === 'object' ? input : {};
  const link = String(raw.announcementLink || '').trim().slice(0, 500);
  return {
    siteName: cleanText(raw.siteName, 60) || DEFAULT_SITE_SETTINGS.siteName,
    tagline: cleanText(raw.tagline, 160) || DEFAULT_SITE_SETTINGS.tagline,
    announcementEnabled: raw.announcementEnabled === true,
    announcementText: String(raw.announcementText || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 300),
    announcementLink: /^https?:\/\/\S+$/i.test(link) ? link : '',
    supportEmail: String(raw.supportEmail || '').trim().slice(0, 120),
    supportPhone: cleanText(raw.supportPhone, 40),
    updatedAt: new Date().toISOString()
  };
}

let siteSettings;
try {
  siteSettings = fs.existsSync(SETTINGS_FILE)
    ? sanitizeSiteSettings(JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')))
    : sanitizeSiteSettings(DEFAULT_SITE_SETTINGS);
} catch (err) {
  console.warn('Could not read site settings, using defaults:', err.message);
  siteSettings = sanitizeSiteSettings(DEFAULT_SITE_SETTINGS);
}

function saveSiteSettings() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(siteSettings, null, 2));
  } catch (err) {
    console.warn('Could not save site settings:', err.message);
  }
}

// Admin login (blocks repeated wrong passwords)
app.post('/api/admin/login', (req, res) => {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (rec && rec.blockedUntil && rec.blockedUntil > now) {
    const mins = Math.ceil((rec.blockedUntil - now) / 60000);
    return res.status(429).json({ error: 'Too many wrong attempts. Try again in ' + mins + ' minute(s).' });
  }
  const username = String((req.body && req.body.username) || '').trim();
  const password = String((req.body && req.body.password) || '');
  const okUser = equalsSecret(username, ADMIN_USERNAME);
  const okPass = equalsSecret(password, ADMIN_PASSWORD);
  if (!okUser || !okPass) {
    const count = (rec && !rec.blockedUntil ? rec.count : 0) + 1;
    if (count >= LOGIN_MAX_ATTEMPTS) {
      loginAttempts.set(ip, { count: 0, blockedUntil: now + LOGIN_BLOCK_MS });
    } else {
      loginAttempts.set(ip, { count: count, blockedUntil: 0 });
    }
    return res.status(401).json({ error: 'Wrong username or password.' });
  }
  loginAttempts.delete(ip);
  const token = signAdminToken();
  logActivity('Admin login', 'Successful login from ' + ip);
  res.json({
    token: token,
    username: ADMIN_USERNAME,
    expiresAt: new Date(now + ADMIN_TOKEN_TTL_MS).toISOString()
  });
});

app.get('/api/admin/me', requireAdmin, (req, res) => {
  res.json({ data: { username: req.admin.username, expiresAt: new Date(req.admin.exp).toISOString() } });
});

// Public: catalog changes so browser pages show the admin's product edits
app.get('/api/catalog-changes', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: catalogChanges });
});

// Public: site settings (announcement bar etc.)
app.get('/api/settings', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: siteSettings });
});

function getAdminProductSource(p, addedSet) {
  if (p.storeId) return 'seller';
  if (addedSet.has(p.id)) return 'added';
  if (curatedProductIds.has(p.id)) return 'curated';
  return 'amazon';
}

function resolveAdminImage(req, body, fallback) {
  const imageData = String(body.imageData || '').trim();
  if (imageData) {
    if (!/^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(imageData)) {
      return { error: 'Uploaded picture must be a PNG, JPG, GIF or WebP image.' };
    }
    if (imageData.length > 2800000) return { error: 'Picture is too large. Choose a smaller image.' };
    let savedFile;
    try {
      savedFile = saveUploadedImage(imageData);
    } catch (err) {
      return { error: 'Could not save the uploaded picture on the server.' };
    }
    if (!savedFile) return { error: 'Could not save the uploaded picture on the server.' };
    return { image: req.protocol + '://' + req.get('host') + '/uploads/' + savedFile };
  }
  if (body.image !== undefined) {
    const image = String(body.image || '').trim();
    if (!image) return { image: fallback };
    if (image.length > 1500) return { error: 'Picture link is too long.' };
    if (image.indexOf('..') !== -1) return { error: 'Invalid picture path.' };
    if (/^https?:\/\/\S+$/i.test(image) || /^[A-Za-z0-9_\-./]+\.(png|jpe?g|gif|webp|svg)(\?.*)?$/i.test(image)) {
      return { image: image };
    }
    return { error: 'Picture link must start with http:// or https://' };
  }
  return { image: null };
}

function deleteStoreCascade(store) {
  const removedProducts = sellerProducts.filter(p => p.storeId === store.id);
  removedProducts.forEach(p => {
    removeUploadedImage(p.image);
    const i = products.findIndex(x => x.id === p.id);
    if (i !== -1) products.splice(i, 1);
  });
  for (let i = sellerProducts.length - 1; i >= 0; i--) {
    if (sellerProducts[i].storeId === store.id) sellerProducts.splice(i, 1);
  }
  const idx = stores.findIndex(s => s.id === store.id);
  if (idx !== -1) stores.splice(idx, 1);
}

// Dashboard stats
app.get('/api/admin/stats', requireAdmin, (req, res) => {
  const addedSet = new Set(catalogChanges.added.map(p => p.id));
  const sourceCounts = { curated: 0, amazon: 0, seller: 0, added: 0 };
  products.forEach(p => { sourceCounts[getAdminProductSource(p, addedSet)]++; });
  const configuredSlots = AD_SLOT_KEYS.filter(k => {
    const s = adsConfig.slots[k];
    return s && (s.unitId || String(s.customHtml || '').trim());
  }).length;
  res.json({
    data: {
      totalProducts: products.length,
      sourceCounts,
      deletedCount: catalogChanges.deleted.length,
      users: users.length,
      stores: stores.length,
      ads: { enabled: adsConfig.enabled, configuredSlots, adsenseClient: adsConfig.adsenseClient },
      site: siteSettings,
      uptimeSeconds: Math.floor(process.uptime())
    }
  });
});

app.get('/api/admin/activity', requireAdmin, (req, res) => {
  res.json({ data: activityLog.slice(0, 50) });
});

// ===== ADMIN: PRODUCTS =====
app.get('/api/admin/products', requireAdmin, (req, res) => {
  const q = cleanText(req.query.q, 80).toLowerCase();
  const source = String(req.query.source || 'all');
  const category = String(req.query.category || '');
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(5, parseInt(req.query.limit, 10) || 15));
  const addedSet = new Set(catalogChanges.added.map(p => p.id));

  let list = products.map(p => ({ p, source: getAdminProductSource(p, addedSet) }));
  if (source !== 'all') list = list.filter(x => x.source === source);
  if (category && category !== 'All') list = list.filter(x => String(x.p.category).toLowerCase() === category.toLowerCase());
  if (q) {
    list = list.filter(x => (x.p.name + ' ' + x.p.brand + ' ' + x.p.category + ' ' + x.p.id).toLowerCase().indexOf(q) !== -1);
  }

  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const items = list.slice(start, start + limit).map(x => {
    const best = x.p.stores && x.p.stores.length ? getBestStore(x.p) : { name: '', price: 0, shipping: 0 };
    return {
      id: x.p.id,
      name: x.p.name,
      brand: x.p.brand,
      category: x.p.category,
      image: x.p.image || '',
      price: best.price + best.shipping,
      storeName: best.name,
      inStock: Array.isArray(x.p.stores) && x.p.stores.some(s => s.inStock),
      rating: getAverageRating(x.p),
      popularity: x.p.popularity,
      ecoFriendly: !!x.p.ecoFriendly,
      source: x.source
    };
  });

  res.json({
    data: {
      items,
      page: safePage,
      totalPages,
      total,
      limit,
      categories: ['All', ...new Set(products.map(p => p.category))].sort()
    }
  });
});

app.get('/api/admin/products/:id', requireAdmin, (req, res) => {
  const product = products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  const addedSet = new Set(catalogChanges.added.map(p => p.id));
  const best = product.stores && product.stores.length ? getBestStore(product) : { name: '', price: 0, shipping: 0 };
  res.json({
    data: {
      product: Object.assign({}, product, {
        bestPrice: best.price + best.shipping,
        bestStore: best.name,
        averageRating: getAverageRating(product)
      }),
      source: getAdminProductSource(product, addedSet)
    }
  });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const b = req.body || {};
  const name = cleanText(b.name, 140);
  const brand = cleanText(b.brand, 60) || 'Generic';
  const category = cleanText(b.category, 60) || 'General';
  const price = Number(b.price);
  const shipping = b.shipping === undefined || b.shipping === '' ? 0 : Number(b.shipping);
  if (!name) return res.status(400).json({ error: 'Product name is required.' });
  if (!Number.isFinite(price) || price <= 0) return res.status(400).json({ error: 'Enter a valid price greater than 0.' });
  if (!Number.isFinite(shipping) || shipping < 0) return res.status(400).json({ error: 'Shipping must be 0 or more.' });

  const storeName = cleanText(b.storeName, 60) || 'ShopSmart Store';
  const storeUrlRaw = String(b.storeUrl || '').trim();
  const storeUrl = /^https?:\/\/\S+$/i.test(storeUrlRaw) ? storeUrlRaw.slice(0, 500) : '';
  const description = cleanText(b.description, 600);
  const inStock = b.inStock !== false;
  const popularityNum = Number(b.popularity);
  const popularity = Number.isFinite(popularityNum) ? Math.min(100, Math.max(0, Math.round(popularityNum))) : 75;

  const imgResult = resolveAdminImage(req, b, 'logo.svg');
  if (imgResult.error) return res.status(400).json({ error: imgResult.error });

  const product = {
    id: 'admin-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    name,
    brand,
    category,
    artwork: 'home',
    image: imgResult.image || 'logo.svg',
    color: '#4f46e5',
    popularity,
    ecoFriendly: Boolean(b.ecoFriendly),
    ecoNote: description.slice(0, 240),
    rating: 0,
    specs: {
      Brand: brand,
      Store: storeName,
      Availability: inStock ? 'In Stock' : 'Out of Stock'
    },
    details: description ? [description] : [],
    priceHistory: [price, price, price, price, price, price],
    stores: [
      { name: storeName, price: price, shipping: shipping, inStock: inStock, niche: false, url: storeUrl }
    ],
    reviews: [],
    createdAt: new Date().toISOString()
  };

  catalogChanges.added.unshift(product);
  products.unshift(product);
  saveCatalogChanges();
  logActivity('Added product', product.name + ' (' + product.id + ')');
  res.status(201).json({ message: 'Product added', data: product });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const idx = products.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found.' });
  const current = products[idx];
  const b = req.body || {};
  const updated = JSON.parse(JSON.stringify(current));

  if (b.name !== undefined) {
    const name = cleanText(b.name, 140);
    if (!name) return res.status(400).json({ error: 'Product name cannot be empty.' });
    updated.name = name;
  }
  if (b.brand !== undefined) updated.brand = cleanText(b.brand, 60) || updated.brand;
  if (b.category !== undefined) updated.category = cleanText(b.category, 60) || updated.category;

  const imgResult = resolveAdminImage(req, b, null);
  if (imgResult.error) return res.status(400).json({ error: imgResult.error });
  if (imgResult.image) updated.image = imgResult.image;

  if (b.description !== undefined) {
    const description = cleanText(b.description, 600);
    updated.ecoNote = description.slice(0, 240);
    updated.details = description ? [description] : [];
  }
  if (b.ecoFriendly !== undefined) updated.ecoFriendly = Boolean(b.ecoFriendly);
  if (b.popularity !== undefined) {
    const pop = Number(b.popularity);
    if (Number.isFinite(pop)) updated.popularity = Math.min(100, Math.max(0, Math.round(pop)));
  }

  const price = b.price === undefined || b.price === '' ? null : Number(b.price);
  const shipping = b.shipping === undefined || b.shipping === '' ? null : Number(b.shipping);
  if (price !== null && (!Number.isFinite(price) || price <= 0)) return res.status(400).json({ error: 'Enter a valid price greater than 0.' });
  if (shipping !== null && (!Number.isFinite(shipping) || shipping < 0)) return res.status(400).json({ error: 'Shipping must be 0 or more.' });
  const storeName = b.storeName !== undefined ? cleanText(b.storeName, 60) : '';
  const storeUrl = b.storeUrl !== undefined ? String(b.storeUrl || '').trim() : null;
  if (storeUrl !== null && storeUrl && !/^https?:\/\/\S+$/i.test(storeUrl) && storeUrl.indexOf('seller.html') !== 0) {
    return res.status(400).json({ error: 'Store link must start with http:// or https://' });
  }
  const inStock = b.inStock !== undefined ? Boolean(b.inStock) : null;

  if (!Array.isArray(updated.stores)) updated.stores = [];
  let target = updated.stores.length ? getBestStore(updated) : null;
  if (!target) {
    target = {
      name: storeName || 'ShopSmart Store',
      price: price !== null ? price : 1,
      shipping: shipping !== null ? shipping : 0,
      inStock: inStock !== false,
      niche: false,
      url: storeUrl || ''
    };
    updated.stores.push(target);
  } else {
    if (storeName) target.name = storeName;
    if (price !== null) target.price = price;
    if (shipping !== null) target.shipping = shipping;
    if (inStock !== null) target.inStock = inStock;
    if (storeUrl !== null) target.url = storeUrl;
  }
  if (storeName && updated.specs && updated.specs.Store) updated.specs.Store = storeName;
  if (price !== null) {
    if (!Array.isArray(updated.priceHistory) || !updated.priceHistory.length) updated.priceHistory = [price];
    else updated.priceHistory[updated.priceHistory.length - 1] = price;
  }

  if (current.storeId) {
    const sIdx = sellerProducts.findIndex(p => p.id === current.id);
    if (sIdx !== -1) sellerProducts[sIdx] = updated;
    else sellerProducts.unshift(updated);
    saveMarketplace();
  } else {
    const aIdx = catalogChanges.added.findIndex(p => p.id === current.id);
    if (aIdx !== -1) {
      catalogChanges.added[aIdx] = updated;
      delete catalogChanges.edits[current.id];
    } else {
      catalogChanges.edits[current.id] = updated;
    }
    saveCatalogChanges();
  }
  products[idx] = updated;
  logActivity('Updated product', updated.name + ' (' + updated.id + ')');
  res.json({ message: 'Product updated', data: updated });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = req.params.id;
  const idx = products.findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found.' });
  const removed = products.splice(idx, 1)[0];

  const sIdx = sellerProducts.findIndex(p => p.id === id);
  if (sIdx !== -1) {
    sellerProducts.splice(sIdx, 1);
    removeUploadedImage(removed.image);
    saveMarketplace();
  } else {
    const aIdx = catalogChanges.added.findIndex(p => p.id === id);
    if (aIdx !== -1) {
      catalogChanges.added.splice(aIdx, 1);
    } else if (catalogChanges.deleted.indexOf(id) === -1) {
      catalogChanges.deleted.push(id);
    }
    delete catalogChanges.edits[id];
    saveCatalogChanges();
  }
  logActivity('Deleted product', removed.name + ' (' + id + ')');
  res.json({ message: 'Product deleted', data: { id: id, name: removed.name } });
});

// ===== ADMIN: STORES =====
app.get('/api/admin/stores', requireAdmin, (req, res) => {
  const data = stores.map(store => {
    const pub = publicStore(store);
    const owner = users.find(u => u.id === store.ownerId);
    pub.ownerEmail = owner ? owner.email : '';
    return pub;
  });
  res.json({ data: data });
});

app.put('/api/admin/stores/:id', requireAdmin, (req, res) => {
  const store = stores.find(s => s.id === req.params.id);
  if (!store) return res.status(404).json({ error: 'Store not found.' });
  const b = req.body || {};
  const name = cleanText(b.name, 60);
  if (name) store.name = name;
  if (b.description !== undefined) store.description = cleanText(b.description, 300);
  if (b.location !== undefined) store.location = cleanText(b.location, 80);
  sellerProducts.filter(p => p.storeId === store.id).forEach(p => {
    p.stores = p.stores.map(s => Object.assign({}, s, { name: store.name }));
    if (p.specs && p.specs.Store) p.specs.Store = store.name;
  });
  saveMarketplace();
  logActivity('Updated store', store.name + ' (' + store.id + ')');
  res.json({ message: 'Store updated', data: publicStore(store) });
});

app.delete('/api/admin/stores/:id', requireAdmin, (req, res) => {
  const store = stores.find(s => s.id === req.params.id);
  if (!store) return res.status(404).json({ error: 'Store not found.' });
  const name = store.name;
  deleteStoreCascade(store);
  saveMarketplace();
  logActivity('Deleted store', name + ' (' + store.id + ')');
  res.json({ message: 'Store and its products deleted', data: { id: store.id, name: name } });
});

// ===== ADMIN: USERS =====
app.get('/api/admin/users', requireAdmin, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const data = users
    .filter(u => !q || ((u.name || '') + ' ' + (u.email || '')).toLowerCase().indexOf(q) !== -1)
    .map(u => {
      const store = stores.find(s => s.ownerId === u.id) || null;
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        preferredCategories: u.preferredCategories || [],
        createdAt: u.createdAt,
        storeId: store ? store.id : null,
        storeName: store ? store.name : ''
      };
    });
  res.json({ data: data });
});

app.put('/api/admin/users/:id', requireAdmin, (req, res) => {
  const user = users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const b = req.body || {};
  if (b.name !== undefined) {
    const name = cleanText(b.name, 80);
    if (!name) return res.status(400).json({ error: 'Name cannot be empty.' });
    user.name = name;
  }
  if (b.email !== undefined) {
    const email = String(b.email || '').toLowerCase().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (users.some(u => u.id !== user.id && u.email === email)) return res.status(409).json({ error: 'Email already used by another user.' });
    user.email = email;
  }
  if (b.preferredCategories !== undefined) {
    user.preferredCategories = Array.isArray(b.preferredCategories)
      ? b.preferredCategories.map(c => cleanText(c, 40)).filter(Boolean).slice(0, 20)
      : [];
  }
  stores.filter(s => s.ownerId === user.id).forEach(s => { s.ownerName = user.name; });
  saveMarketplace();
  logActivity('Updated user', user.email);
  res.json({
    message: 'User updated',
    data: { id: user.id, name: user.name, email: user.email, preferredCategories: user.preferredCategories, createdAt: user.createdAt }
  });
});

app.put('/api/admin/users/:id/password', requireAdmin, (req, res) => {
  const user = users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const password = String((req.body && req.body.password) || '');
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  user.passwordHash = hashPassword(password);
  saveMarketplace();
  logActivity('Reset user password', user.email);
  res.json({ message: 'Password updated for ' + user.email });
});

app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  const idx = users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found.' });
  const user = users.splice(idx, 1)[0];
  const ownedStores = stores.filter(s => s.ownerId === user.id).slice();
  ownedStores.forEach(deleteStoreCascade);
  saveMarketplace();
  logActivity('Deleted user', user.email);
  res.json({ message: 'User deleted', data: { id: user.id, email: user.email } });
});

// ===== ADMIN: SITE SETTINGS =====
app.get('/api/admin/settings', requireAdmin, (req, res) => {
  res.json({ data: siteSettings });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  siteSettings = sanitizeSiteSettings(Object.assign({}, siteSettings, req.body || {}));
  saveSiteSettings();
  logActivity('Updated site settings', siteSettings.siteName);
  res.json({ message: 'Settings saved', data: siteSettings });
});

// ==================== 5. 404 & ERROR HANDLING ====================
app.use('/api/*', (req, res) => {
  res.status(404).json({
    error: 'API endpoint not found',
    requested: req.originalUrl,
    availableEndpoints: '/api/health'
  });
});

// 404 for all other web page requests
app.use((req, res, next) => {
  if (req.accepts('html')) {
    return res.status(404).sendFile(path.join(__dirname, '404.html'));
  }
  res.status(404).json({ error: 'Not found', requested: req.originalUrl });
});

app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message
  });
});

// ==================== 6. SERVER START ====================
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`  ShopSmart REST API Server running successfully!  `);
    console.log(`  - Local:   http://localhost:${PORT}             `);
    console.log(`  - Health:  http://localhost:${PORT}/api/health  `);
    console.log(`  - Catalog: http://localhost:${PORT}/api/products`);
    console.log(`====================================================`);
  });
}

module.exports = app;
