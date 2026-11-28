# ShopSmart — Intelligent Price Comparison & Smart Shopping Platform

> **Final Year Project (FYP) & CEP Engineering Submission**  
> An Unbiased, Real-Time E-Commerce Multi-Store Price Aggregator, Recommendation Engine & Smart Shopping Assistant.

---

## 📌 1. Project Overview & Problem Statement

Modern online shoppers waste significant time navigating multiple fragmented e-commerce websites (Amazon, BestBuy, Daraz, local niche retailers) to find the best deal. Most commercial aggregators prioritize sponsored listings rather than authentic lowest prices. 

**ShopSmart** solves this with:
- **Zero-Sponsored Unbiased Price Comparison:** Calculates total checkout cost (item price + shipping) across multiple stores in real time.
- **Weighted Scoring AI Recommendation Engine:** Dynamically suggests products based on explicit category preferences and browsing history with recency decay.
- **Support for Local & Niche Retailers:** Highlights small, indie, and eco-friendly vendors alongside major global retailers.
- **Stateless REST API Backend:** Powered by Node.js + Express with JWT authentication, ready for Postman verification and cloud deployment.

---

## 🛠️ 2. Technology Stack Architecture

| Layer | Technology | Role & Defense Justification |
| :--- | :--- | :--- |
| **Frontend UI** | **HTML5, Tailwind CSS, Modern JavaScript (ES6+)** | Zero-build fast load time, responsive on mobile & desktop, dark mode support, and seamless dual-mode (REST API + Local Fallback). |
| **Backend API** | **Node.js + Express.js** | Non-blocking asynchronous event loop; concurrent multi-store API aggregation (`Promise.all`), clean RESTful architecture. |
| **Database** | **In-Memory Store + MongoDB / MySQL Schema** | Ready for MongoDB Atlas (flexible document schema) or MySQL (relational ERD). |
| **Security & Auth** | **Stateless Token / SHA-256 / JWT** | Secure password hashing, tokenized session verification, CORS protection. |
| **Testing & Tools** | **Postman Collection, VS Code, Git** | Pre-configured `ShopSmart_API.postman_collection.json` with 13 automated test requests. |
| **Cloud Hosting** | **Vercel (Frontend) + Render (Backend) + MongoDB Atlas (DB)** | Cloud-native deployment workflow ready for production defense. |

---

## 📂 3. Project Directory Structure

```text
ShopSmart-FYP/
├── server.js                                         # Production Express REST API backend
├── shopsmart_node_js_rest_api_backend_starter.js     # Starter reference backend (synced)
├── shopsmart_web_application.html                    # Complete full-featured frontend application
├── index.html                                        # Web root frontend entry point
├── shopsmart_technology_stack_architecture_guide.md  # Comprehensive architecture & engineering guide
├── ShopSmart_API.postman_collection.json             # Ready-to-import Postman test collection
├── package.json                                      # Project dependencies and run scripts
├── package-lock.json                                 # Dependency lockfile
├── .env                                              # Environment configuration (PORT, JWT_SECRET)
├── .env.example                                      # Environment template
└── README.md                                         # Project documentation & defense guide
```

---

## 🚀 4. Quick Start Guide

### ⚡ 1-Click Launch (Recommended for Windows)
Simply **double-click** [`start.bat`](file:///C:/xampp/htdocs/shopsmart-abd/start.bat) in the project root. It will:
1. Verify Node.js installation.
2. Auto-install dependencies if missing.
3. Automatically launch your default browser to `http://localhost:5000`.
4. Start the Express REST API backend server.

---

### Manual Launch (Command Line)

### Step 1: Install Dependencies
Open your terminal / command prompt in this folder:
```bash
npm install
```
*(Dependencies: `express`, `cors`, `dotenv`)*

### Step 2: Start the Backend Server
```bash
npm start
```
*(For auto-reload during development: `npm run dev`)*

The server will start on:
- **API Base:** `http://localhost:5000/api`
- **Health Check:** `http://localhost:5000/api/health`
- **Product Catalog:** `http://localhost:5000/api/products`

### Step 3: Launch the Frontend
You have two flexible ways to open the frontend:
1. **Directly in Browser:** Double-click `index.html` or `shopsmart_web_application.html`.  
   *(The app detects `http://localhost:5000/api` automatically and shows a green badge `REST API Online (:5000)`)*.
2. **Via Express Server:** Open `http://localhost:5000` or `http://localhost:5000/index.html` in your web browser.

---

## 📡 5. REST API Specification

**Base URL:** `http://localhost:5000/api`

| Method | Endpoint | Description | Request Query / Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Server uptime, health, and catalog stats | None |
| `GET` | `/categories` | Get all product categories | None |
| `GET` | `/brands` | Get all available brands | None |
| `GET` | `/products` | Filter, search, and sort products | `?q=sony&category=Audio&maxPrice=400&eco=true&niche=true&sort=price-asc` |
| `GET` | `/products/:id` | Single product + sorted multi-store prices | Path parameter `:id` (e.g., `p1`) |
| `POST` | `/products/:id/reviews` | Submit a verified user review | `{ "user": "Ali", "rating": 5, "comment": "Saved $30!" }` |
| `POST` | `/recommendations` | Weighted recommendation algorithm | `{ "preferredCategories": ["Laptops"], "browsingHistory": ["p1", "p2"] }` |
| `POST` | `/auth/register` | Register new user account | `{ "name": "Ali", "email": "ali@uni.edu", "password": "pass" }` |
| `POST` | `/auth/login` | Authenticate user & get auth token | `{ "email": "ali@uni.edu", "password": "pass" }` |
| `GET` | `/lists` | Get user shopping lists | None |
| `POST` | `/lists` | Create a new shopping list | `{ "name": "University Setup" }` |
| `POST` | `/lists/:id/items` | Add product to shopping list | `{ "productId": "p2" }` |
| `DELETE` | `/lists/:id` | Delete a shopping list | None |
| `GET` | `/alerts` | Get active price drop alerts | None |
| `POST` | `/alerts` | Create or update price drop alert | `{ "productId": "p2", "targetPrice": 1120 }` |
| `DELETE` | `/alerts/:id` | Remove a price drop alert | None |
| `POST` | `/alerts/:id/simulate` | Simulate instant price drop (FYP Demo) | None |

---

## 📬 6. Postman Testing for FYP Evaluation

We have generated **`ShopSmart_API.postman_collection.json`** in this folder:
1. Open **Postman**.
2. Click **Import** (top left) → select `ShopSmart_API.postman_collection.json`.
3. The collection is pre-grouped into 6 folders:
   - `1. System & Health`
   - `2. Products & Multi-Store Comparison`
   - `3. Personalized Recommendations Engine`
   - `4. User Authentication`
   - `5. Shopping Lists Organizer`
   - `6. Price Drop Alerts`
4. Run the requests to verify 200 OK and 201 Created responses.
5. Capture screenshots for your **FYP Interim / Final Report** and presentation slides!

---

## 🧠 7. Recommendation Engine Algorithm (Defense Details)

The recommendation engine calculates a dynamic composite score for every catalog item:

$$\text{Score} = (0.1 \times \text{Popularity}) + (2.0 \times \text{AvgRating}) + (6.0 \times \text{CategoryWeight}) + (4.0 \times \text{BrandWeight}) + \text{EcoBonus}$$

- **Category Preferences:** Each user-selected category grants $+5$ weight multiplier.
- **Browsing History Decay:** Most recently viewed items receive higher weight ($5 - \text{index}$), fading out older interests.
- **Top 4 Selection:** Highest scoring items are served on the "Recommended For You" shelf with transparent reasoning badges (e.g., *"Matches your Laptops interest"*).

---

## 🗄️ 8. Database Schema Designs

### Option A: MongoDB Document Schema (NoSQL)
- `users`: `{ _id, fullName, email, passwordHash, preferredCategories: [], browsingHistory: [] }`
- `products`: `{ _id, name, brand, category, ecoFriendly, specs: {}, stores: [{ name, price, shipping, inStock, niche, url }], reviews: [{ user, rating, verified, comment, date }] }`
- `shoppingLists`: `{ _id, userId, name, items: [{ productId, checked }] }`
- `priceAlerts`: `{ _id, userId, productId, targetPrice, triggered }`

### Option B: MySQL Relational Schema (SQL ERD)
Full normalized DDL definitions for `users`, `products`, `store_listings`, `reviews`, `shopping_lists`, and `price_alerts` are provided in `shopsmart_technology_stack_architecture_guide.md`.

---

## 🎓 9. FYP Presentation & Defense Checklist

- [x] Node.js REST API running on port 5000 with clean JSON responses.
- [x] Interactive web interface with real-time multi-store price comparison.
- [x] Unbiased price calculation factoring shipping fees.
- [x] Working AI personalization shelf with live updates.
- [x] Side-by-side comparison matrix (up to 3 products).
- [x] Price drop alerts with simulated trigger for live demo.
- [x] Postman Collection ready with automated endpoints.
- [x] Architecture guide and database schema documentation.
