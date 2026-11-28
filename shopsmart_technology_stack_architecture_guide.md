# ShopSmart — Technology Stack & Full-Stack Architecture Guide

This document locks in your **Technology Stack** from the FYP proposal and translates it into a concrete, defense-ready engineering architecture covering **Frontend, Backend, Database, Tools, and Cloud Hosting**.

---

## 1. Recommended Final Stack (Best Fit for Your FYP)
Your proposal lists flexible options (`JS/Flutter`, `Node.js/Python`, `MySQL/Firebase/MongoDB`). For a 16-week Agile FYP with a small team, locking in **one cohesive stack** avoids integration delays:

| Layer | Selected Technology | Why This Choice Wins for Your FYP & CEP Defense |
| :--- | :--- | :--- |
| **Frontend** | **HTML5, CSS3 (Tailwind), JavaScript** | Already matches your live `shopsmart.html` prototype; zero build friction, fast responsive UI, and shares JavaScript with the backend. *(Optional later: Flutter Web/Mobile consumes the exact same REST APIs.)* |
| **Backend** | **Node.js + Express.js (REST APIs)** | Non-blocking I/O is ideal for aggregating multiple third-party e-commerce APIs concurrently (`Promise.all`). *(Alternative: Python FastAPI if you plan to run scikit-learn ML recommendations directly in the backend.)* |
| **Database** | **MongoDB (via Atlas)** *(or MySQL)* | Product specs and multi-store listings vary wildly across categories (e.g., laptops vs. headphones). MongoDB's flexible JSON documents map cleanly to API responses. *(MySQL schema is also provided below if your supervisor prefers relational SQL.)* |
| **Auth & Security** | **JWT + bcrypt** *(or Firebase Auth)* | Industry-standard stateless authentication, password hashing, CORS protection, and input validation. |
| **Tools** | **VS Code, GitHub, Figma, Postman** | Full modern SDLC: design in Figma, code in VS Code, test REST endpoints in Postman, track Agile sprints on GitHub. |
| **Cloud Hosting** | **Vercel (Frontend) + Render (Backend) + MongoDB Atlas (DB)** | Free-tier friendly, HTTPS-enabled, auto-deploys directly from GitHub pushes. |

---

## 2. System Architecture Diagram

```text
+-------------------------------------------------------------------+
|                        CLIENT LAYER (Frontend)                    |
|   HTML / CSS / JavaScript (shopsmart.html)  [or Flutter App]      |
|   - Search & Filters   - Compare UI   - Lists   - User Account    |
+---------------------------------+---------------------------------+
                                  | HTTPS / JSON (REST APIs)
                                  v
+-------------------------------------------------------------------+
|                   APPLICATION LAYER (Backend)                     |
|              Node.js + Express.js  (or Python FastAPI)            |
|  +------------------+  +------------------+  +-----------------+  |
|  | Auth Middleware  |  | Aggregation &    |  | Recommendation  |  |
|  | (JWT / bcrypt)   |  | Price Matching   |  | Scoring Engine  |  |
|  +------------------+  +--------+---------+  +-----------------+  |
+---------------------------------+---------------------------------+
                   |                               |
                   v                               v
+----------------------------------+  +-----------------------------+
|       DATA LAYER (Database)      |  |   EXTERNAL E-COMMERCE APIs  |
|   MongoDB Atlas / MySQL /        |  |   Amazon, BestBuy, Daraz,   |
|   Firebase                       |  |   Local/Niche Store Feeds   |
|  - Users       - Products        |  +-----------------------------+
|  - Reviews     - ShoppingLists   |
|  - PriceAlerts - BrowsingHistory |
+----------------------------------+
```

---

## 3. Database Schema Design

### Option A: MySQL (Relational Schema)
Use this if your FYP evaluation requires an ERD (Entity-Relationship Diagram) and normalized SQL tables:

```sql
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  preferred_categories JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE products (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  brand VARCHAR(80) NOT NULL,
  category VARCHAR(80) NOT NULL,
  eco_friendly BOOLEAN DEFAULT FALSE,
  specs JSON,
  popularity INT DEFAULT 0
);

CREATE TABLE store_listings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id VARCHAR(36) NOT NULL,
  store_name VARCHAR(100) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  shipping DECIMAL(10,2) DEFAULT 0.00,
  in_stock BOOLEAN DEFAULT TRUE,
  is_niche_store BOOLEAN DEFAULT FALSE,
  vendor_url VARCHAR(500) NOT NULL,
  last_synced TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id VARCHAR(36) NOT NULL,
  user_id INT,
  author_name VARCHAR(100) NOT NULL,
  rating DECIMAL(2,1) NOT NULL,
  verified_purchase BOOLEAN DEFAULT TRUE,
  comment TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE shopping_lists (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  list_name VARCHAR(100) NOT NULL,
  items JSON NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE price_alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  product_id VARCHAR(36) NOT NULL,
  target_price DECIMAL(10,2) NOT NULL,
  triggered BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);
```

### Option B: MongoDB (Document Schema)
In MongoDB, `store_listings` and `reviews` can be embedded directly inside the `products` collection for single-query reads:
- `users`: `{ _id, fullName, email, passwordHash, preferredCategories: [], browsingHistory: [] }`
- `products`: `{ _id, name, brand, category, ecoFriendly, specs: {}, stores: [{ name, price, shipping, inStock, niche, url }], reviews: [{ user, rating, verified, comment, date }] }`
- `shoppingLists`: `{ _id, userId, name, items: [{ productId, checked }] }`
- `priceAlerts`: `{ _id, userId, productId, targetPrice, triggered }`

---

## 4. REST API Specification (Ready for Postman)

Base URL (Local): `http://localhost:5000/api`

| Method | Endpoint | Description | Query / Body Parameters |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Verify server & API status | None |
| `GET` | `/products` | Search, filter, and sort products | `?q=sony&category=Audio&maxPrice=400&eco=true&sort=price-asc` |
| `GET` | `/products/:id` | Get product details + multi-store price comparison | Path param `:id` (e.g., `p1`) |
| `POST` | `/products/:id/reviews` | Add a verified user review | `{ "user": "Ali", "rating": 5, "comment": "Great deal!" }` |
| `POST` | `/recommendations` | Get personalized product picks | `{ "preferredCategories": ["Laptops"], "browsingHistory": ["p1"] }` |
| `POST` | `/auth/register` | Register a new user account | `{ "name": "Ali", "email": "ali@uni.edu", "password": "secret" }` |
| `POST` | `/auth/login` | Authenticate & receive session token | `{ "email": "ali@uni.edu", "password": "secret" }` |
| `GET` | `/lists` | Retrieve user shopping lists | None |
| `POST` | `/lists` | Create a new shopping list | `{ "name": "University Setup" }` |
| `GET` | `/alerts` | Retrieve active price drop alerts | None |
| `POST` | `/alerts` | Create a price drop alert | `{ "productId": "p2", "targetPrice": 1100 }` |

---

## 5. Development Tools & Cloud Deployment Workflow

### 1. VS Code Project Structure
```text
shopsmart-fyp/
├── frontend/
│   └── index.html          # Your shopsmart.html UI
├── backend/
│   ├── server.js           # Express REST API server
│   ├── package.json        # Dependencies (express, cors, dotenv)
│   └── .env                # PORT, DB_URI, JWT_SECRET (never commit!)
├── docs/
│   ├── figma-wireframes/   # Exported UI screens from Figma
│   └── postman_collection.json
└── README.md
```

### 2. GitHub Agile (Scrum) Workflow
- `main`: Always deployable, production-ready code.
- `develop`: Active integration branch for current sprint.
- `feature/price-comparison`, `feature/recommendations`, `feature/auth`: Feature branches merged via Pull Requests after testing.

### 3. Postman Testing Checklist
1. Start the backend locally (`node server.js`).
2. Create a Postman Collection named **ShopSmart API**.
3. Save requests for `GET /api/products`, `GET /api/products/p1`, `POST /api/products/p1/reviews`, and `POST /api/auth/register`.
4. Export the collection and include screenshots in your **FYP Final Report** as proof of API testing.

### 4. Cloud Deployment (Free Tier)
1. **Database:** Create a free M0 cluster on **MongoDB Atlas** (or free MySQL on **Aiven / Railway**) and copy the connection string into `.env`.
2. **Backend:** Push `backend/` to GitHub → connect to **Render.com** (Web Service) → add environment variables → get live API URL (e.g., `https://shopsmart-api.onrender.com`).
3. **Frontend:** Point your `fetch()` base URL in `shopsmart.html` to the Render URL → deploy `frontend/` to **Vercel** or **Netlify**.