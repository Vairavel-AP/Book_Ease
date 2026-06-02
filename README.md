# 📅 BookEase — Multi-tenant Booking System

A full-stack booking platform built with React, Node.js, Express, and PostgreSQL.
Multiple businesses (tenants) share one platform. Each has its own staff, services, and bookings.

---

## 🗂️ Project Structure

```
booking-system/
├── server/                  ← Node + Express backend
│   ├── index.js             ← Entry point
│   ├── db/
│   │   ├── pool.js          ← PostgreSQL connection
│   │   ├── migrate.js       ← Creates all tables
│   │   └── seed.js          ← Demo data
│   ├── middleware/
│   │   ├── auth.js          ← JWT middleware + role guard
│   │   └── mailer.js        ← Nodemailer email helper
│   └── routes/
│       ├── auth.js          ← Register / Login / Me
│       ├── services.js      ← CRUD services
│       ├── staff.js         ← CRUD staff
│       ├── availability.js  ← Staff schedules
│       ├── bookings.js      ← Create / list / update bookings
│       └── public.js        ← Public slot finder (no auth)
│
└── client/                  ← React frontend
    └── src/
        ├── App.js
        ├── api/axios.js     ← Axios instance with JWT header
        ├── context/AuthContext.js
        ├── pages/
        │   ├── Login.js
        │   ├── Register.js
        │   ├── Dashboard.js
        │   ├── BookingsPage.js
        │   ├── ServicesPage.js
        │   ├── StaffPage.js
        │   └── PublicBooking.js  ← /book/:slug (no login needed)
        └── components/layout/Navbar.js
```

---

## ✅ Prerequisites

Make sure these are installed on your machine:

| Tool       | Version  | Check with          |
|------------|----------|---------------------|
| Node.js    | ≥ 18     | `node -v`           |
| npm        | ≥ 9      | `npm -v`            |
| PostgreSQL | ≥ 14     | `psql --version`    |

---

## 🚀 Step-by-Step Setup

### Step 1 — Create the Postgres database

Open a terminal and run:

```bash
psql -U postgres
```

Inside psql, run:

```sql
CREATE DATABASE booking_system;
\q
```

---

### Step 2 — Set up the server

```bash
# Navigate to server folder
cd booking-system/server

# Install dependencies
npm install

# Copy environment file
cp .env.example .env
```

Now open `.env` and fill in your values:

```env
PORT=5000
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/booking_system
JWT_SECRET=any_long_random_string_here
CLIENT_URL=http://localhost:3000

# For email (use Mailtrap.io free account for dev)
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=your_mailtrap_user
SMTP_PASS=your_mailtrap_pass
SMTP_FROM=noreply@bookingapp.com
```

---

### Step 3 — Run database migrations

```bash
# Still inside server/
npm run db:migrate
```

You should see: `✅  Migration complete`

---

### Step 4 — Seed demo data

```bash
npm run db:seed
```

You should see:
```
✅  Seed complete
   Admin    → admin@demosalon.com   / admin123
   Customer → customer@example.com / customer123
   Tenant slug → demo-salon
```

---

### Step 5 — Start the server

```bash
npm run dev
```

Server runs at: **http://localhost:5000**
Health check: http://localhost:5000/api/health

---

### Step 6 — Set up the React client

Open a **new terminal**:

```bash
cd booking-system/client

# Install dependencies
npm install

# Start the React app
npm start
```

React app runs at: **http://localhost:3000**

---

## 🔐 Demo Login Credentials

| Role     | Email                    | Password     | Slug        |
|----------|--------------------------|--------------|-------------|
| Admin    | admin@demosalon.com      | admin123     | demo-salon  |
| Customer | customer@example.com     | customer123  | demo-salon  |

---

## 🌐 Key Pages

| URL                       | Description                         | Auth?    |
|---------------------------|-------------------------------------|----------|
| `/login`                  | Sign in                             | No       |
| `/register`               | Create customer account             | No       |
| `/dashboard`              | Overview + recent bookings          | Yes      |
| `/bookings`               | All bookings (admin) / own (customer) | Yes   |
| `/services`               | Manage services                     | Admin    |
| `/staff`                  | Manage staff & assignments          | Admin    |
| `/book/demo-salon`        | Public 3-step booking widget        | No       |

---

## 📡 API Endpoints

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me

GET    /api/services
POST   /api/services
PUT    /api/services/:id
DELETE /api/services/:id

GET    /api/staff
POST   /api/staff
PUT    /api/staff/:id
DELETE /api/staff/:id

GET    /api/availability/:staffId
POST   /api/availability/:staffId

GET    /api/bookings
POST   /api/bookings
PATCH  /api/bookings/:id/status
DELETE /api/bookings/:id

GET    /api/public/:slug/services   (no auth)
GET    /api/public/:slug/slots      (no auth)
```

---

## 🔧 Troubleshooting

**`ECONNREFUSED` on DB connection**
→ Make sure PostgreSQL is running: `sudo service postgresql start` (Linux) or open Postgres.app (Mac)

**`relation "tenants" does not exist`**
→ Run migrations first: `npm run db:migrate`

**Port 3000 or 5000 already in use**
→ Kill the process: `lsof -ti:5000 | xargs kill`

**Email not sending**
→ Sign up at https://mailtrap.io (free), paste SMTP creds in `.env`

---

## 🏗️ Extending the Project

- Add **Stripe payments** at booking confirmation
- Add **calendar view** (FullCalendar.io)
- Add **tenant admin panel** to create new businesses
- Add **SMS reminders** via Twilio
- Deploy server to **Railway** and client to **Vercel**
