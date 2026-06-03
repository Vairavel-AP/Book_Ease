const pool = require('./pool');

const migrate = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);

    // Business types enum
    await client.query(`
      DO $$ BEGIN
        CREATE TYPE business_type AS ENUM ('salon','medical','fitness','spa','consulting');
      EXCEPTION WHEN duplicate_object THEN null;
      END $$`);

    // Payment status enum
    await client.query(`
      DO $$ BEGIN
        CREATE TYPE payment_status AS ENUM ('pending','paid','refunded','failed');
      EXCEPTION WHEN duplicate_object THEN null;
      END $$`);

    // Booking status enum
    await client.query(`
      DO $$ BEGIN
        CREATE TYPE booking_status AS ENUM ('pending','confirmed','cancelled','completed','no_show');
      EXCEPTION WHEN duplicate_object THEN null;
      END $$`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS tenants (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name          TEXT NOT NULL,
        slug          TEXT UNIQUE NOT NULL,
        business_type business_type NOT NULL DEFAULT 'salon',
        description   TEXT,
        phone         TEXT,
        address       TEXT,
        logo_url      TEXT,
        plan          TEXT NOT NULL DEFAULT 'free',
        stripe_account_id TEXT,
        created_at    TIMESTAMPTZ DEFAULT now()
      )`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id     UUID REFERENCES tenants(id) ON DELETE CASCADE,
        email         TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        role          TEXT NOT NULL DEFAULT 'customer',
        full_name     TEXT NOT NULL,
        phone         TEXT,
        avatar_url    TEXT,
        created_at    TIMESTAMPTZ DEFAULT now(),
        UNIQUE (tenant_id, email)
      )`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS services (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id     UUID REFERENCES tenants(id) ON DELETE CASCADE,
        name          TEXT NOT NULL,
        description   TEXT,
        duration_mins INT NOT NULL DEFAULT 60,
        price         NUMERIC(10,2) NOT NULL DEFAULT 0,
        category      TEXT,
        is_active     BOOLEAN DEFAULT true,
        created_at    TIMESTAMPTZ DEFAULT now()
      )`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS staff (
        id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id   UUID REFERENCES tenants(id) ON DELETE CASCADE,
        user_id     UUID REFERENCES users(id),
        full_name   TEXT NOT NULL,
        email       TEXT,
        phone       TEXT,
        title       TEXT,
        bio         TEXT,
        avatar_url  TEXT,
        is_active   BOOLEAN DEFAULT true,
        created_at  TIMESTAMPTZ DEFAULT now()
      )`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS staff_services (
        staff_id   UUID REFERENCES staff(id) ON DELETE CASCADE,
        service_id UUID REFERENCES services(id) ON DELETE CASCADE,
        PRIMARY KEY (staff_id, service_id)
      )`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS availability (
        id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        staff_id    UUID REFERENCES staff(id) ON DELETE CASCADE,
        day_of_week INT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
        start_time  TIME NOT NULL,
        end_time    TIME NOT NULL
      )`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id           UUID REFERENCES tenants(id) ON DELETE CASCADE,
        user_id             UUID REFERENCES users(id),
        staff_id            UUID REFERENCES staff(id),
        service_id          UUID REFERENCES services(id),
        starts_at           TIMESTAMPTZ NOT NULL,
        ends_at             TIMESTAMPTZ,
        status              booking_status NOT NULL DEFAULT 'pending',
        notes               TEXT,
        cancellation_reason TEXT,
        created_at          TIMESTAMPTZ DEFAULT now()
      )`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS payments (
        id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        booking_id            UUID REFERENCES bookings(id) ON DELETE CASCADE,
        tenant_id             UUID REFERENCES tenants(id),
        amount                NUMERIC(10,2) NOT NULL,
        currency              TEXT DEFAULT 'inr',
        status                payment_status DEFAULT 'pending',
        stripe_payment_intent TEXT UNIQUE,
        stripe_client_secret  TEXT,
        paid_at               TIMESTAMPTZ,
        refunded_at           TIMESTAMPTZ,
        created_at            TIMESTAMPTZ DEFAULT now()
      )`);

    await client.query(`CREATE INDEX IF NOT EXISTS idx_bookings_tenant    ON bookings(tenant_id, starts_at)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_bookings_staff     ON bookings(staff_id, starts_at)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_bookings_user      ON bookings(user_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_payments_booking   ON payments(booking_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_avail_staff_day    ON availability(staff_id, day_of_week)`);

    await client.query('COMMIT');
    console.log('✅  Migration complete');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌  Migration failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    pool.end();
  }
};

migrate();
