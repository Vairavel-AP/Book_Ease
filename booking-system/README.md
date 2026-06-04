# 📅 BookEase v3 — Professional Multi-tenant Booking System

React + Node.js + Express + PostgreSQL · 3 Businesses · 5 Services Each · Email Confirmations

---

## 🏢 3 Businesses Included

| Business       | Icon | Slug            | Services |
|----------------|------|-----------------|----------|
| Glamour Salon  | 💇   | glamour-salon   | Haircut, Colour, Blow Dry, Facial, Bridal Makeup |
| CityMed Clinic | 🏥   | citymed-clinic  | General Consultation, Cardiology, Dermatology, Physiotherapy, Health Screening |
| FitZone Gym    | 💪   | fitzone-gym     | Personal Training, Yoga, Zumba, Nutrition Consult, Body Composition |

---

## 🔑 All Demo Credentials

| Business       | Role     | Email                         | Password    |
|----------------|----------|-------------------------------|-------------|
| Glamour Salon  | Admin    | admin@glamoursalon.com        | admin123    |
| Glamour Salon  | Customer | customer@glamoursalon.com     | customer123 |
| CityMed Clinic | Admin    | admin@citymed.com             | admin123    |
| CityMed Clinic | Customer | customer@citymed.com          | customer123 |
| FitZone Gym    | Admin    | admin@fitzone.com             | admin123    |
| FitZone Gym    | Customer | customer@fitzone.com          | customer123 |

---

## 🚀 Setup Commands (do these in order)

### Step 1 — Create database
```bash
psql -U postgres
```
```sql
CREATE DATABASE bookease;
\q
```

### Step 2 — Server setup
```bash
cd booking-system/server
npm install
cp .env.example .env
```

Open `server/.env` and update:
```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/bookease
JWT_SECRET=J7#mK9$vXqP2@nL5wRtY8&cZdFhA3eBsNuG6jQ4kMpW1oI0yT

# Mailtrap — Reset credentials, copy fresh password
SMTP_HOST=sandbox.smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=your_user
SMTP_PASS=your_fresh_password
SMTP_FROM=noreply@bookease.app
```

### Step 3 — Run migrations
```bash
npm run db:migrate
```
Expected: `✅  Migration complete`

### Step 4 — Seed all 3 businesses
```bash
npm run db:seed
```
Expected output with all credentials printed.

### Step 5 — Start server
```bash
npm run dev
```
→ Running at **http://localhost:5000**

### Step 6 — Client setup (new terminal)
```bash
cd booking-system/client
npm install
npm start
```
→ Running at **http://localhost:3000**

---

## 🌐 All App Pages

| URL                        | Description                          | Auth    |
|----------------------------|--------------------------------------|---------|
| `/`                        | Landing with all 3 businesses        | No      |
| `/login`                   | 2-step: pick business → credentials  | No      |
| `/register`                | 3-step: role → business → details    | No      |
| `/dashboard`               | Stats + bookings + quick actions     | Yes     |
| `/bookings`                | All bookings with filter tabs        | Yes     |
| `/services`                | Add/edit/delete services (modal)     | Admin   |
| `/staff`                   | Add/edit/delete staff                | Admin   |
| `/book/glamour-salon`      | 3-step public booking wizard         | No      |
| `/book/citymed-clinic`     | 3-step public booking wizard         | No      |
| `/book/fitzone-gym`        | 3-step public booking wizard         | No      |
| `/booking-success/:id`     | Confirmation page after booking      | Yes     |

---

## 🔧 Troubleshooting

**Postgres not connecting:**
```bash
sudo service postgresql start      # Linux
brew services start postgresql     # Mac
```

**Port in use:**
```bash
lsof -ti:5000 | xargs kill
lsof -ti:3000 | xargs kill
```

**npm install fails:**
```bash
npm install --legacy-peer-deps
```

**Email not sending:**
- Go to mailtrap.io → My Sandbox → Reset Credentials → copy fresh password
- Emails still won't break the app — booking is saved regardless
