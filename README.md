# 📅 BookEase v2 — Professional Multi-tenant Booking System

Full-stack booking platform — **React + Node.js + Express + PostgreSQL + Stripe**

---

## 🗂️ Project Structure

```
booking-system/
├── server/
│   ├── index.js                  ← Express entry point
│   ├── .env.example
│   ├── db/
│   │   ├── pool.js               ← PostgreSQL connection pool
│   │   ├── migrate.js            ← Creates all tables
│   │   └── seed.js               ← Demo data (5 businesses)
│   ├── middleware/
│   │   ├── auth.js               ← JWT verify + role guard
│   │   └── mailer.js             ← Email confirmations
│   └── routes/
│       ├── auth.js
│       ├── services.js
│       ├── staff.js
│       ├── availability.js
│       ├── bookings.js
│       ├── payments.js           ← Stripe PaymentIntent
│       └── public.js             ← No-auth booking API
│
└── client/
    ├── .env.example
    └── src/
        ├── App.js
        ├── index.css             ← Full design system
        ├── api/axios.js
        ├── context/AuthContext.js
        ├── components/layout/Navbar.js
        └── pages/
            ├── Landing.js
            ├── Dashboard.js
            ├── BookingsPage.js
            ├── PaymentPage.js
            ├── auth/
            │   ├── Login.js      ← 2-step: business picker → credentials
            │   └── Register.js   ← 3-step: role → business type → form
            ├── admin/
            │   ├── ServicesPage.js
            │   └── StaffPage.js
            └── public/
                └── PublicBooking.js  ← 4-step booking wizard
```

---

## ✅ Prerequisites

| Tool       | Version | Check            |
| ---------- | ------- | ---------------- |
| Node.js    | ≥ 18    | `node -v`        |
| npm        | ≥ 9     | `npm -v`         |
| PostgreSQL | ≥ 14    | `psql --version` |

---

## 🚀 Setup (do this exactly, in order)

### 1. Create the database

```bash
psql -U postgres
```

Inside psql:

```sql
CREATE DATABASE bookease;
\q
```

---

### 2. Server — install & configure

```bash
cd booking-system/server
npm install
cp .env.example .env
```

---

### 3. Run migrations

```bash
npm run db:migrate
```

Expected: `✅  Migration complete`

---

### 4. Seed demo data

```bash
npm run db:seed
```

Expected:

```
✅  Seed complete
  Tenant slug  → glamour-salon
  Admin        → admin@glamour.com / admin123
  Customer     → customer@example.com / customer123
```

---

### 5. Start the server

```bash
npm run dev
```

Server → **http://localhost:5000**
Health → http://localhost:5000/api/health

---

### 6. Client — install & configure (new terminal)

```bash
cd booking-system/client
npm install
cp .env.example .env
```

Open `.env` and fill in:

```env
REACT_APP_STRIPE_PUBLISHABLE_KEY=pk_test_XXXXXXXXXXXXXXXXXXXXXXXX
```

```bash
npm start
```

App → **http://localhost:3000**

---

## 🔑 Demo Login Credentials

| Role     | Email                | Password    | Slug          |
| -------- | -------------------- | ----------- | ------------- |
| Admin    | admin@glamour.com    | admin123    | glamour-salon |
| Customer | customer@example.com | customer123 | glamour-salon |

---

## 🌐 App Pages

| URL                   | What it does                           | Auth  |
| --------------------- | -------------------------------------- | ----- |
| `/`                   | Landing page with all features         | No    |
| `/login`              | 2-step: pick business → sign in        | No    |
| `/register`           | 3-step: role → business type → form    | No    |
| `/dashboard`          | Stats, recent bookings, quick links    | Yes   |
| `/bookings`           | All bookings with filter tabs          | Yes   |
| `/services`           | Add/edit/delete services               | Admin |
| `/staff`              | Add/edit/delete staff, assign services | Admin |
| `/book/glamour-salon` | 4-step public booking wizard           | No    |
| `/pay/:bookingId`     | Stripe card payment page               | Yes   |

---

## 💳 Stripe Test Cards

| Card Number         | Result       |
| ------------------- | ------------ |
| 4242 4242 4242 4242 | ✅ Success   |
| 4000 0000 0000 9995 | ❌ Declined  |
| 4000 0025 0000 3155 | 🔐 3D Secure |

Use any future expiry and any 3-digit CVC.

---

## 🏢 5 Business Types

| Business       | Icon | Slug           |
| -------------- | ---- | -------------- |
| Glamour Salon  | 💇   | glamour-salon  |
| CityMed Clinic | 🏥   | citymed-clinic |
| FitZone Gym    | 💪   | fitzone-gym    |
| Serenity Spa   | 🧘   | serenity-spa   |
| ProConsult     | 💼   | pro-consult    |

---

## 📡 All API Endpoints

```
POST  /api/auth/register
POST  /api/auth/login
GET   /api/auth/me
GET   /api/auth/tenants

GET   /api/services
POST  /api/services
PUT   /api/services/:id
DELETE /api/services/:id

GET   /api/staff
POST  /api/staff
PUT   /api/staff/:id
DELETE /api/staff/:id

GET   /api/availability/:staffId
POST  /api/availability/:staffId

GET   /api/bookings
GET   /api/bookings/:id
POST  /api/bookings
PATCH /api/bookings/:id/status

POST  /api/payments/create-intent
POST  /api/payments/confirm
POST  /api/payments/refund
GET   /api/payments/booking/:bookingId

GET   /api/public/businesses
GET   /api/public/:slug
GET   /api/public/:slug/services
GET   /api/public/:slug/staff
GET   /api/public/:slug/slots
```

# <<<<<<< HEAD

---

## 🔧 Troubleshooting

**PostgreSQL not connecting**

```bash
# Linux
sudo service postgresql start
# Mac
brew services start postgresql
```

**Port in use**

```bash
lsof -ti:5000 | xargs kill
lsof -ti:3000 | xargs kill
```

**`relation does not exist` error**
→ Run `npm run db:migrate` first

**Stripe not working**
→ Make sure both `.env` files are filled in (server = sk_test, client = pk_test)

**npm install fails on client**
→ Try `npm install --legacy-peer-deps`

> > > > > > > 028b6cb (Update Features)

---

## 🚢 Deploy to Production

| Service  | Use for             |
| -------- | ------------------- |
| Railway  | Node.js server + DB |
| Vercel   | React client        |
| Supabase | Managed PostgreSQL  |
| SendGrid | Production emails   |
