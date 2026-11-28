# ShopSmart — Intelligent Price Comparison & Smart Shopping Platform

> **Final Year Project (FYP) & CEP Engineering Submission**  
> An Unbiased, Real-Time E-Commerce Multi-Store Price Aggregator, Recommendation Engine & Smart Shopping Assistant.  
> **Status:** ✅ **Production Ready & Defense Verified (78/78 Automated QA Tests Passed)**

---

## 📌 1. Project Overview & Problem Statement

Modern online shoppers waste significant time navigating multiple fragmented e-commerce websites (Amazon, BestBuy, Walmart, Daraz, local niche retailers) to find the best deal. Commercial aggregators often prioritize sponsored listings rather than authentic lowest prices.

**ShopSmart** solves this with:
- **Zero-Sponsored Unbiased Price Comparison:** Calculates total landed checkout cost (item price + shipping) across multiple stores in real time.
- **Direct Real-Store Product Search & Checkout:** Clicking **"Go to Store ↗"** automatically opens the real retailer's search engine with the exact product pre-searched, eliminating repetitive typing.
- **Smart Auth Session Redirect:** If a guest clicks a store deal, ShopSmart saves their destination, prompts a quick sign-in, and automatically redirects them to the store search immediately after login.
- **Weighted Scoring AI Recommendation Engine:** Dynamically suggests products based on explicit category preferences and browsing history with recency decay.
- **Full Relational Schema (Option B SQL):** Includes a complete, 1-click importable `database.sql` with 60 products (10 per category) and 196+ live store listings.
- **Stateless REST API Backend:** Powered by Node.js + Express with JWT authentication, ready for Postman verification and cloud deployment.

---

## 🛠️ 2. Technology Stack Architecture

| Layer | Technology | Role & Defense Justification |
| :--- | :--- | :--- |
| **Frontend UI** | **HTML5, Tailwind CSS, Modern JavaScript (ES6+)** | Zero-build fast load time, responsive on mobile & desktop, dark mode support, and dual-mode operation (REST API + Local Fallback). |
| **Backend API** | **Node.js + Express.js** | Non-blocking asynchronous event loop; concurrent multi-store API aggregation (`Promise.all`), clean RESTful architecture. |
| **Database** | **MySQL / MariaDB (`database.sql`) + MongoDB Ready** | Full relational ERD with foreign keys and CASCADE delete, plus flexible NoSQL document schema support. |
| **Security & Auth** | **Stateless Token / SHA-256 / JWT** | Secure password hashing, tokenized session verification, CORS protection, and redirect session preservation. |
| **Testing & Tools** | **Automated QA Suite (`test-website-qa.js`), Postman, VS Code** | 78 automated test cases passing; pre-configured `ShopSmart_API.postman_collection.json` with 13 API endpoints. |
| **Cloud Hosting** | **Render (Backend & Full-Stack) / Vercel (Frontend)** | Free-tier cloud-native deployment workflow ready for live defense presentation. |

---

## 📂 3. Project Directory Structure

```text
shopsmart-abd/
├── database.sql                                      # Complete MySQL relational schema & 60-product seed catalog
├── server.js                                         # Production Express REST API backend server
├── start.bat                                         # 1-click Windows launcher (starts backend & opens browser)
├── test-website-qa.js                                # Automated QA test suite (78 route, HTML & API tests)
├── index.html                                        # Web root & primary marketplace storefront
├── shopsmart_web_application.html                    # Synced core web application prototype
├── categories.html                                   # Dedicated Department Hubs & Category Catalog
├── deals.html                                        # Hot Deals, Price Drop Tracker & Bundled Basket
├── compare.html                                      # Side-by-side 3-product comparison matrix
├── about.html                                        # System Architecture, FYP Methodology & Team Guide
├── 404.html                                          # User-friendly error recovery page
├── shopsmart-shared.js                               # Shared core library (state, store search builder, modals)
├── shopsmart-styles.css                              # Custom responsive typography & Tailwind overrides
├── shopsmart_technology_stack_architecture_guide.md  # Comprehensive architecture & engineering guide
├── DEPLOYMENT.md                                     # Production cloud deployment guide (Render / Vercel)
├── ShopSmart_API.postman_collection.json             # Postman test collection for FYP evaluation
├── package.json                                      # Project dependencies & npm scripts
├── package-lock.json                                 # Dependency lockfile
├── .env                                              # Environment configuration (PORT, DB credentials, JWT)
├── .env.example                                      # Environment template
├── sitemap.xml                                       # SEO XML sitemap
├── robots.txt                                        # Search engine crawler policies
└── README.md                                         # Project documentation & client guide
```

---

## 🚀 4. Quick Start Guide (Kistarah Run Karein)

### ⚡ Option 1: 1-Click Launch (Recommended for Windows)
Simply **double-click** [`start.bat`](file:///C:/xampp/htdocs/shopsmart-abd/start.bat) in the project folder. It will:
1. Verify your Node.js runtime.
2. Auto-install dependencies (`npm install`) if missing.
3. Launch your default browser to `http://localhost:5000`.
4. Start the Express REST API backend server.

---

### 💻 Option 2: Command Line Launch

#### Step 1: Install Dependencies
Open your command prompt or terminal in this folder:
```bash
npm install
```
*(Dependencies: `express`, `cors`, `dotenv`)*

#### Step 2: Start the Backend Server
```bash
npm start
```
*(For development with hot-reloading: `npm run dev`)*

The server will start on:
- **API Base:** `http://localhost:5000/api`
- **Health Check:** `http://localhost:5000/api/health`
- **Product Catalog:** `http://localhost:5000/api/products`

#### Step 3: Open the Frontend
- **Via Express Server:** Open `http://localhost:5000` or `http://localhost:5000/index.html`.
- **Direct File Access:** Double-click `index.html` in file explorer. The frontend automatically detects if the backend is online and displays a green badge `REST API Online (:5000)`.

---

## 🗄️ 5. MySQL Database Setup (`database.sql` — Option B)

A production-grade, fully normalized relational SQL script is provided in [`database.sql`](file:///C:/xampp/htdocs/shopsmart-abd/database.sql).

### How to Import into phpMyAdmin / MySQL (1-Click Import):
1. Open **XAMPP Control Panel** and start the **MySQL** module.
2. Open your browser and go to `http://localhost/phpmyadmin`.
3. Click the **Import** tab in the top navigation bar.
4. Click **Choose File** and select `C:\xampp\htdocs\shopsmart-abd\database.sql`.
5. Click **Go** (bottom right).
6. The entire `shopsmart_db` database, all 6 tables, foreign keys, indexes, and 60 products will be created automatically!

### Via MySQL Command Line:
```bash
C:\xampp\mysql\bin\mysql.exe -u root -p < database.sql
```

### Relational Schema (ERD Tables):
1. **`users`**: User accounts with SHA-256/bcrypt password hash, preferred categories (JSON), and timestamps.
2. **`products`**: Catalog items with category, brand, artwork, image, color, popularity, eco credentials, specs (JSON), and 30-day price history (JSON).
3. **`store_listings`**: Multi-vendor price records linked to `products(id)` with `ON DELETE CASCADE`. Stores item price, shipping cost, in-stock status, and vendor URL.
4. **`reviews`**: Verified customer reviews with star ratings (1.0 - 5.0) linked to `products(id)` and `users(id)`.
5. **`shopping_lists`**: Bundled shopping baskets linked to `users(id)` storing product item arrays (JSON).
6. **`price_alerts`**: Price drop notification thresholds linked to `users(id)` and `products(id)`.

### 📦 Expanded Catalog: 60 Products (10 per Category)
Every department contains at least **10 rich products** covering all price ranges, brands, and filter criteria:
- **Audio (10 Products):** Sony WH-1000XM5, Sonos Era 100, Apple AirPods Pro 2, Bose QuietComfort Ultra, Sennheiser Momentum 4, JBL Flip 6, Sony WF-1000XM5, Marshall Stanmore III, Anker Soundcore Space One, Audio-Technica ATH-M50x.
- **Laptops (10 Products):** MacBook Air 13" M3, Dell XPS 14 OLED, Lenovo ThinkPad X1 Carbon, ASUS ROG Zephyrus G14, HP Spectre x360, MacBook Pro 14" M3 Pro, Acer Swift Go 14, Microsoft Surface Laptop 7, Framework Laptop 13, Lenovo IdeaPad Slim 3.
- **Smartphones (10 Products):** Samsung Galaxy S25, Google Pixel 9 Pro, Apple iPhone 16 Pro, OnePlus 12, Samsung Galaxy Z Flip 6, Google Pixel 8a, Motorola Edge 50 Ultra, Apple iPhone 15, Nothing Phone (2), Xiaomi 14 Ultra.
- **Wearables (10 Products):** Garmin Forerunner 265, Apple Watch Series 10, Samsung Galaxy Watch 7, Oura Ring Gen 3, Apple Watch Ultra 2, Garmin Fenix 7 Pro, Fitbit Charge 6, WHOOP 4.0, Amazfit GTR 4, Google Pixel Watch 3.
- **Home & Eco (10 Products):** EcoFlow Smart Air Purifier, Breville Barista Express, EcoWatt Solar Power Station, Dyson V15 Detect, Philips Hue Starter Kit, Ecobee Smart Thermostat, Instant Pot Duo Crisp, Roborock S8 Pro Ultra, Ninja Air Fryer Pro XL, AeroGarden Harvest.
- **Cameras (10 Products):** Fujifilm X-S20, Sony Alpha A7 IV, Canon EOS R6 Mark II, GoPro HERO 13 Black, DJI Mini 4 Pro, Nikon Z f, Panasonic Lumix S5 II, Insta360 X4, Sony ZV-E10, Canon PowerShot V10.

---

## 🔄 6. MongoDB vs. MySQL Migration Guide

If you decide to permanently switch the running backend from MongoDB/In-Memory to MySQL (Option B):

### Requirements:
1. **MySQL / MariaDB Server:** Running locally via XAMPP (`C:\xampp\mysql`) or cloud (Aiven, Railway, Supabase).
2. **Install MySQL Driver:**
   ```bash
   npm install mysql2 dotenv
   ```
3. **Configure `.env`:**
   ```env
   PORT=5000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=shopsmart_db
   JWT_SECRET=ShopSmart_Defense_Secret_Key_2026
   ```

### Removing MongoDB:
1. Run `npm uninstall mongoose mongodb`.
2. Remove any `MONGODB_URI` from `.env`.
3. In `server.js`, replace Mongoose queries with standard connection pool queries (`pool.query('SELECT ...')`).
4. Import `database.sql` into MySQL as shown above.

---

## ⚡ 7. Smart External Store Checkout & Auto-Search Redirect

The **"Go to Store ↗"** button features intelligent vendor search integration and an authentication handoff:

```text
[User Clicks "Go to Store ↗"]
           │
           ▼
 Is User Logged In?
      /         \
    YES          NO
    /             \
Open Checkout     1. Save target search URL in sessionStorage
Confirmation      2. Show alert: "Sign in required to continue"
Modal with Live   3. Open Sign In / Register Modal with Banner
Search Notice     4. User enters Name & Email -> Signs in
    │             5. System reads saved session & clears it
    │             6. Auto-redirects directly to Partner Store Search!
    ▼
[Opens Partner Store directly with Product searched in search bar!]
```

### Supported Partner Stores & Search Query Formats:
- **BestBuy:** `https://www.bestbuy.com/site/searchpage.jsp?st=${encodeURIComponent(product)}`
- **Amazon:** `https://www.amazon.com/s?k=${encodeURIComponent(product)}`
- **Walmart:** `https://www.walmart.com/search?q=${encodeURIComponent(product)}`
- **Target:** `https://www.target.com/s?searchTerm=${encodeURIComponent(product)}`
- **Apple / Dell / Samsung / Google Store / Daraz / Newegg / eBay:** Automatically mapped to internal product search query parameters.
- **Local / Niche Stores:** Targeted web search query linking vendor and product name together.

---

## 📡 8. REST API Specification

**Base URL:** `http://localhost:5000/api`

| Method | Endpoint | Description | Query / Body Parameters |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Server uptime, health, and catalog count | None |
| `GET` | `/categories` | Retrieve all product departments | None |
| `GET` | `/brands` | Retrieve all catalog brands | None |
| `GET` | `/products` | Search, filter, and sort products | `?q=sony&category=Audio&maxPrice=400&eco=true&niche=true&sort=price-asc` |
| `GET` | `/products/:id` | Single product + sorted multi-store prices | Path param `:id` (e.g., `p1`) |
| `POST` | `/products/:id/reviews` | Submit verified customer review | `{ "user": "Ali", "rating": 5, "comment": "Great deal!" }` |
| `POST` | `/recommendations` | Weighted recommendation algorithm | `{ "preferredCategories": ["Laptops"], "browsingHistory": ["p1", "p2"] }` |
| `POST` | `/auth/register` | Register new user account | `{ "name": "Ali", "email": "ali@uni.edu", "password": "pass" }` |
| `POST` | `/auth/login` | Authenticate user & receive JWT token | `{ "email": "ali@uni.edu", "password": "pass" }` |
| `GET` | `/lists` | Retrieve user shopping lists | None |
| `POST` | `/lists` | Create a new shopping list | `{ "name": "University Setup" }` |
| `DELETE` | `/lists/:id` | Delete a shopping list | Path param `:id` |
| `GET` | `/alerts` | Retrieve active price drop alerts | None |
| `POST` | `/alerts` | Create or update price drop alert | `{ "productId": "p2", "targetPrice": 1120 }` |
| `POST` | `/alerts/:id/simulate` | Simulate instant price drop (Demo) | Path param `:id` |

---

## 🧪 9. Automated QA Testing & Audit Suite

ShopSmart includes an automated QA test suite that audits static files, HTML landmarks, SEO metadata, JSON-LD schemas, security policies, and live REST API routes.

Run the test suite anytime:
```bash
node test-website-qa.js
```

### Audit Results:
```text
====================================================
       SHOPSMART FULL QA AUDIT & TEST SUITE         
====================================================
--- 1. STATIC FILES & CODEBASE AUDIT ---
  [PASS] All HTML files exist with valid <title>, <meta description>, responsive viewports
  [PASS] Skip-to-content accessibility landmarks verified
  [PASS] Zero exposed secrets (no private keys in codebase)
  [PASS] All JSON-LD structured data blocks parse as valid JSON
--- 2. LIVE HTTP ROUTES & ENDPOINTS AUDIT ---
  [PASS] Root /, /categories, /deals, /compare, /about, /sitemap.xml return 200 OK
  [PASS] 404 handler returns proper status code
--- 3. REST API ENDPOINTS AUDIT ---
  [PASS] GET /api/health returns 200 OK
  [PASS] GET /api/products returns filtered catalog
  [PASS] GET /api/products/:id verifies multi-store listings
  [PASS] POST /api/products/:id/reviews creates verified review
  [PASS] POST /api/recommendations scores personalized recommendations
====================================================
TOTAL PASSED: 78 | TOTAL FAILED: 0
STATUS: ALL QA TESTS PASSED (100% READY)
====================================================
```

---

## 🧠 10. Recommendation Engine Algorithm (Defense Details)

The recommendation engine calculates a dynamic composite score for every catalog item:

$$\text{Score} = (0.1 \times \text{Popularity}) + (2.0 \times \text{AvgRating}) + (6.0 \times \text{CategoryWeight}) + (4.0 \times \text{BrandWeight}) + \text{EcoBonus}$$

- **Category Preferences:** Each user-selected category grants a $+5$ weight multiplier.
- **Browsing History Decay:** Most recently viewed items receive higher weight ($5 - \text{index}$), fading out older interests.
- **Top Selection:** Highest scoring items are served on the "Recommended For You" shelf with transparent reasoning badges (e.g., *"Matches your Laptops interest"*).

---

## 💬 11. خلاصہ برائے یوزر / کلائنٹ (Client Quick Reference in Roman Urdu)

1. **Project Chalane Ka Aasan Tareeqa:**
   - Agar aap Windows par hain to sirf `start.bat` par double-click karein. Backend server auto start ho jayega aur browser khud khul jayega.
   - Command prompt se chalane ke liye: `npm start` likhein aur `http://localhost:5000` open karein.
2. **SQL Database (`database.sql`) Kaise Use Karein:**
   - XAMPP mein MySQL start karein aur `http://localhost/phpmyadmin` open karein.
   - **Import** tab par click karein aur `database.sql` choose kar ke **Go** press karein.
   - 60 products (har category mein 10 products), 196+ store listings aur reviews automatic import ho jayenge.
3. **"Go to Store" Button Ka Feature:**
   - Jab koi user `Go to Store ↗` par click karta hai, system real-world store (BestBuy, Amazon, Walmart waghaira) ke search bar mein wahi product auto search karta hai.
   - Agar user pehle se logged in nahi hai to site pehle login mangti hai aur login hotay hi wahi store search page auto-redirect ho jata hai, taake user ko dobara kuch search na karna pare!
4. **Testing & QA Verification:**
   - Project ki health aur routes check karne ke liye terminal mein `node test-website-qa.js` run karein. Tamam 78 checks pass hain.

---

## 🎓 12. FYP Defense Checklist

- [x] Node.js Express REST API running on port 5000 with clean JSON responses.
- [x] Interactive web interface with real-time multi-store price comparison.
- [x] Unbiased price calculation factoring shipping fees.
- [x] Working AI personalization shelf with live updates.
- [x] Side-by-side comparison matrix (up to 3 products).
- [x] Price drop alerts with simulated trigger for live demo.
- [x] Postman Collection ready with automated endpoints.
- [x] Architecture guide and normalized database schema documentation.
- [x] Standalone `database.sql` file with 60 products (10 per category).
- [x] Smart store checkout redirect with pre-login session capture.
- [x] Automated QA test suite (78/78 checks passing).
