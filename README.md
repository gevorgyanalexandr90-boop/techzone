# TECHZONE — Premium Electronics E‑Commerce Platform

A full-stack online electronics store with a modern storefront, a real REST API, and a complete admin dashboard.

| Layer | Stack |
| --- | --- |
| Frontend | React 19, Vite 6, TypeScript, Tailwind CSS 4, Framer Motion, React Router 7, Zustand, Recharts |
| Backend | Node.js 20+, Express 4, TypeScript, Zod validation, JWT auth, bcrypt password hashing, Multer uploads |
| Database | PostgreSQL 14+ with Prisma ORM 7 (migrations + seed) |

---

## ✨ Features

**Storefront**
- Home page: animated hero (live featured products), categories, featured products, best sellers, new arrivals, special offers, promo banners, popular brands, customer reviews
- 9 categories: Smartphones, Laptops, Tablets, Smartwatches, Headphones, Gaming Consoles, TVs & Monitors, Computer Accessories, Smart Home
- Catalog with live search suggestions, filters (category, brand, price, rating, in stock, on sale, featured), sorting (newest, popularity, rating, price, name), pagination — all URL-synced and shareable
- Product page: image gallery, price + discount %, color and storage options (option price add-ons), stock status, specifications, add to cart / buy now, wishlist, share, related products, rating breakdown, reviews with "verified purchase" badges
- Cart: works for guests (saved locally) and signed-in users (saved on the server). The guest cart merges into the account on sign-in. Quantity +/−, remove, automatic totals (subtotal, shipping, tax), free-shipping progress
- Checkout: contact form, saved or new delivery address, payment method selection, order notes, order summary, client- and server-side validation, order confirmation
- Accounts: register, login, logout, profile editing, password change, order history with status tracking and cancellation, saved addresses (CRUD + default), wishlist
- Dark / light mode (remembers your choice, follows system by default), fully responsive, loading skeletons, error states with retry, empty states, toasts

**Admin dashboard** (`/admin`)
- KPIs: total sales, orders, customers, products, 30-day trend vs previous 30 days, average order value
- Charts: revenue (30 days / 12 months), orders by status, sales by category; top products; low-stock alerts; recent orders
- Products: list, search, filter, add / edit / delete (archives instead of deleting if the product has orders), show/hide, feature, multi-image upload with drag-to-reorder, color/storage options, specifications
- Categories & brands: create, edit, delete (protected when in use)
- Orders: filter by status, search, detail drawer, status workflow (Pending → Processing → Shipped → Delivered / Cancelled), payment status updates. Cancelling restocks items automatically
- Customers: search, view orders and addresses, enable/disable accounts, grant/revoke admin
- Inventory: stock levels, stock value, low/out-of-stock filters, add/remove/set stock adjustments with reasons, full stock-movement history

**Backend**
- JWT authentication (Bearer header or httpOnly cookie), bcrypt hashing, role-based authorization (CUSTOMER / ADMIN)
- Stock-safe checkout: one DB transaction with conditional stock decrement (no overselling under concurrent orders), stock-movement log, sold counts, cart clearing
- Zod validation on every input, consistent JSON errors (422 with per-field messages), Prisma error mapping, 404 handler
- Security: Helmet, CORS allow-list, rate limiting (stricter on auth), upload type/size limits, path-traversal-safe file deletion, no account enumeration on login

---

## 📁 Project structure

```
techzone/
├── README.md
├── docker-compose.yml          # Optional: local PostgreSQL
├── server/                     # Express + Prisma API
│   ├── prisma/
│   │   ├── schema.prisma       # Data model (11 tables)
│   │   ├── migrations/         # SQL migrations
│   │   └── seed.ts             # Sample products, users, orders, reviews
│   ├── prisma.config.ts        # Prisma 7 config (DB URL, seed command)
│   ├── src/
│   │   ├── config/env.ts       # Validated environment variables
│   │   ├── lib/prisma.ts       # Prisma client (pg driver adapter)
│   │   ├── middleware/         # auth, validation, errors, uploads
│   │   ├── modules/
│   │   │   ├── auth/           # register, login, logout, me
│   │   │   ├── users/          # profile, password, addresses
│   │   │   ├── catalog/        # products, categories, brands, reviews
│   │   │   ├── shop/           # cart, wishlist, orders, pricing
│   │   │   └── admin/          # stats, orders, customers, inventory, uploads
│   │   ├── utils/
│   │   ├── app.ts              # Express app
│   │   └── index.ts            # Server entry
│   └── .env.example
└── client/                     # React + Vite storefront & admin
    ├── src/
    │   ├── components/         # ui/, layout/, product/, forms/
    │   ├── pages/              # storefront, account/, admin/
    │   ├── store/              # auth, cart, wishlist, theme, config (Zustand)
    │   ├── hooks/              # useApi, useSession
    │   └── lib/                # api client, types, utils
    └── .env.example
```

---

## 🚀 Installation

### 1. Prerequisites
- **Node.js 20.19+** (Node 22 LTS recommended): `node -v`
- **PostgreSQL 14+**, installed locally or started with Docker (see below)

### 2. Start PostgreSQL

**Option A, Docker (easiest):**
```bash
docker compose up -d
```
This starts Postgres on `localhost:5432` with user `postgres`, password `postgres`, and database `techzone`.

**Option B, local install:** create a database:
```bash
psql -U postgres -c "CREATE DATABASE techzone;"
```

### 3. Backend
```bash
cd server
cp .env.example .env          # then edit DATABASE_URL and JWT_SECRET if needed
npm install                   # also generates the Prisma client
npx prisma migrate deploy     # creates all tables
npm run db:seed               # loads sample data
npm run dev                   # API on http://localhost:5000
```
Check it: <http://localhost:5000/api/health> should return `{"status":"ok","db":"up"}`.

### 4. Frontend (in a second terminal)
```bash
cd client
cp .env.example .env
npm install
npm run dev                   # http://localhost:5173
```
Vite proxies `/api` and `/uploads` to the backend, so there is no CORS setup in development.

### 5. Sign in

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@techzone.com` | `Admin@12345` |
| Customer | `emma.johnson@example.com` | `Customer@123` |

The admin dashboard is at <http://localhost:5173/admin>. **Change the admin password** (Account → Change password) or set `SEED_ADMIN_PASSWORD` before seeding in any shared environment.

---

## 🔧 Environment variables

### `server/.env`
| Variable | Description | Default |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection string | — (required) |
| `JWT_SECRET` | Secret for signing tokens (≥16 chars; use 48+ random bytes in prod) | — (required) |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `BCRYPT_ROUNDS` | bcrypt cost factor | `12` |
| `PORT` | API port | `5000` |
| `CLIENT_URL` | Allowed frontend origin(s), comma-separated | `http://localhost:5173` |
| `API_PUBLIC_URL` | Public API URL used for uploaded image links | `http://localhost:5000` |
| `UPLOAD_DIR` / `MAX_UPLOAD_MB` | Upload folder and per-file limit | `uploads` / `5` |
| `TAX_RATE` | Sales tax rate (0.08 = 8%) | `0.08` |
| `FREE_SHIPPING_THRESHOLD` / `SHIPPING_FLAT_RATE` | Shipping rules (USD) | `99` / `9.99` |
| `STORE_BANK_DETAILS` | Shown to customers paying by bank transfer (`\n` = new line) | empty |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Admin account created by the seed | see above |

### `client/.env`
| Variable | Description | Default |
| --- | --- | --- |
| `VITE_API_URL` | API base URL. Keep `/api` in dev; set the full URL in production | `/api` |
| `VITE_DEV_API_PROXY` | Backend address for the Vite dev proxy | `http://localhost:5000` |

---

## 📜 Useful scripts

**server/**
| Command | Description |
| --- | --- |
| `npm run dev` | Start API with hot reload |
| `npm run build` / `npm start` | Compile to `dist/` and run in production |
| `npm run typecheck` | TypeScript check |
| `npx prisma migrate deploy` | Apply migrations |
| `npm run prisma:migrate` | Create a new migration after editing `schema.prisma` (dev) |
| `npm run db:seed` | Reset and reload sample data (⚠️ deletes existing data) |
| `npm run db:reset` | Drop, re-migrate and seed |
| `npm run prisma:studio` | Visual database browser |

**client/**
| Command | Description |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Type-check + production build to `dist/` |
| `npm run preview` | Preview the production build |

---

## 🌐 REST API overview

All responses use `{ success, data, meta?, message? }`. Validation errors return `422` with `errors: { field: message }`.
Authenticate with `Authorization: Bearer <token>` (the token comes back from login/register) or the httpOnly cookie.

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Public |
| GET | `/api/auth/me` | User |
| GET/PATCH | `/api/users/me` · PATCH `/api/users/me/password` | User |
| GET/POST/PUT/DELETE | `/api/users/me/addresses[/:id]` | User |
| GET | `/api/products` (`q, category, brand, minPrice, maxPrice, minRating, inStock, onSale, featured, sort, page, limit`) | Public |
| GET | `/api/products/suggest?q=` · `/api/products/:slug` | Public |
| POST · PUT · PATCH `/:id/status` · DELETE | `/api/products` | Admin |
| GET · POST | `/api/products/:id/reviews` | Public · User |
| GET | `/api/reviews/recent` · DELETE `/api/reviews/:id` | Public · Owner/Admin |
| GET · POST/PATCH/DELETE | `/api/categories`, `/api/brands` | Public · Admin |
| GET/POST/PATCH/DELETE | `/api/cart`, `/api/cart/items[/:id]`, POST `/api/cart/merge` | User |
| GET/POST/DELETE | `/api/wishlist`, `/api/wishlist/ids`, `/api/wishlist/:productId` | User |
| POST · GET | `/api/orders`, `/api/orders/:id`, POST `/api/orders/:id/cancel` | User |
| GET | `/api/admin/stats` | Admin |
| GET · PATCH | `/api/admin/orders`, `/api/admin/orders/:id/status`, `/api/admin/orders/:id/payment` | Admin |
| GET · PATCH | `/api/admin/customers[/:id]` | Admin |
| GET · POST | `/api/admin/inventory`, `/api/admin/inventory/:id/adjust`, `/api/admin/inventory/movements` | Admin |
| GET | `/api/admin/products[/:id]` (includes hidden products) | Admin |
| POST · DELETE | `/api/admin/uploads` (multipart field `images`, up to 8) · `/api/admin/uploads/:filename` | Admin |
| GET | `/api/health`, `/api/config` | Public |

---

## 🗄️ Data model

`User` ─< `Address` · `User` ─< `CartItem` >─ `Product` · `User` ─< `WishlistItem` >─ `Product`
`User` ─< `Order` ─< `OrderItem` >─ `Product` · `User` ─< `Review` >─ `Product`
`Category` ─< `Product` >─ `Brand` · `Product` ─< `StockMovement`

Order items snapshot the product name, image, unit price and chosen options, so order history never changes when products are edited.

---

## 💳 About payments

Checkout records the customer's chosen payment method (card, PayPal, bank transfer, cash on delivery) with payment status **Pending**. Admins then mark it **Paid / Refunded / Failed** in *Admin → Orders*. Cash-on-delivery orders become **Paid** automatically when delivered, and cancelled paid orders become **Refunded**. The site never collects card numbers.

Charging cards online requires a merchant account with a payment provider (for example Stripe or PayPal) and their API keys. The place to add it is `createOrderFromCart` in `server/src/modules/shop/orders.service.ts`: create a payment intent / checkout session there and mark the order `PAID` from the provider's webhook.

---

## ▲ Deploy to Vercel (frontend + backend)

The repo deploys as **two Vercel projects** from the same GitHub repository.

**1. Backend project (`server`)**
1. Vercel → *Add New… → Project* → import the GitHub repo → **Root Directory: `server`** → Deploy (the first build may fail until the database is connected, which is expected).
2. Project → **Storage → Create → Neon (Postgres)** → connect it to the project. This adds `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
3. Project → **Storage → Create → Blob** → connect it. This adds `BLOB_READ_WRITE_TOKEN` (needed for admin image uploads).
4. Project → **Settings → Environment Variables**, add:
   - `JWT_SECRET`: a long random string
   - `SEED_ADMIN_PASSWORD`: the admin password for the live site (**required**: the default one is public in this README)
   - `NODE_ENV` = `production`
   - `CLIENT_URL`: the frontend URL from step 2 (e.g. `https://techzone-web.vercel.app`)
5. **Deployments → Redeploy.** The build runs `prisma migrate deploy` and loads the sample catalog **only if the database is empty**, so later deploys never wipe data. Check `https://<backend>.vercel.app/api/health`.

**2. Frontend project (`client`)**
1. *Add New… → Project* → same repo → **Root Directory: `client`**.
2. Environment variable `VITE_API_URL` = `https://<backend>.vercel.app/api`
3. Deploy. Then put this frontend URL into the backend's `CLIENT_URL` and redeploy the backend.

## 🏭 Production deployment (any server)

1. Provision PostgreSQL and set `DATABASE_URL`.
2. Server: set `NODE_ENV=production`, a strong `JWT_SECRET`, `CLIENT_URL=https://your-store.com`, `API_PUBLIC_URL=https://api.your-store.com`, then:
   ```bash
   npm ci && npx prisma migrate deploy && npm run build && npm start
   ```
   Run behind a reverse proxy (Nginx, Caddy) with HTTPS. Keep the `uploads/` folder on persistent storage, or swap Multer's disk storage for S3/Cloudinary in `src/middleware/upload.ts`.
3. Client: set `VITE_API_URL=https://api.your-store.com/api`, run `npm run build`, and serve `client/dist` from any static host. Configure an SPA fallback that rewrites unknown paths to `index.html`.
4. Only seed sample data in demo environments (`npm run db:seed` wipes existing data).

---

## 📝 Notes

- Sample product data (names, specs, prices) is illustrative demo content. Product photos are loaded from Unsplash. If any image fails to load, the storefront shows a styled placeholder, and admins can upload their own photos from the product editor.
- Passwords are hashed with `bcryptjs`, a pure-JavaScript bcrypt implementation. It produces standard bcrypt hashes and needs no native build tools on Windows or macOS.
