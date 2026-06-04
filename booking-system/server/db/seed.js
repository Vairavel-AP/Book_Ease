const pool = require('./pool');
const bcrypt = require('bcryptjs');

/* ─── helper ─────────────────────────────────────────────────── */
async function addStaff(client, tenantId, name, email, title, bio, serviceIds, days = [1,2,3,4,5,6]) {
  const r = await client.query(
    `INSERT INTO staff (tenant_id, full_name, email, title, bio)
     VALUES ($1,$2,$3,$4,$5) RETURNING id`,
    [tenantId, name, email, title, bio]
  );
  const sid = r.rows[0].id;
  for (const svId of serviceIds)
    await client.query(`INSERT INTO staff_services VALUES ($1,$2) ON CONFLICT DO NOTHING`, [sid, svId]);
  for (const day of days)
    await client.query(
      `INSERT INTO availability (staff_id, day_of_week, start_time, end_time) VALUES ($1,$2,'09:00','18:00')`,
      [sid, day]
    );
  return sid;
}

async function addService(client, tenantId, name, desc, mins, price, cat) {
  const r = await client.query(
    `INSERT INTO services (tenant_id, name, description, duration_mins, price, category)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
    [tenantId, name, desc, mins, price, cat]
  );
  return r.rows[0].id;
}

async function addTenant(client, name, slug, type, tagline, desc, phone, address, email) {
  const r = await client.query(
    `INSERT INTO tenants (name, slug, business_type, tagline, description, phone, address, email)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name RETURNING id`,
    [name, slug, type, tagline, desc, phone, address, email]
  );
  return r.rows[0].id;
}

async function addUser(client, tenantId, email, password, role, fullName, phone) {
  const hash = await bcrypt.hash(password, 10);
  await client.query(
    `INSERT INTO users (tenant_id, email, password_hash, role, full_name, phone)
     VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (tenant_id, email) DO NOTHING`,
    [tenantId, email, hash, role, fullName, phone]
  );
}

/* ─── main seed ──────────────────────────────────────────────── */
const seed = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    /* ══════════════════════════════════════════════════════
       BUSINESS 1 — GLAMOUR SALON
    ══════════════════════════════════════════════════════ */
    const s1 = await addTenant(client,
      'Glamour Salon', 'glamour-salon', 'salon',
      'Where Beauty Meets Perfection',
      'Premium hair & beauty salon with expert stylists and top-quality products.',
      '+91 98765 11111', '12, MG Road, Coimbatore', 'hello@glamoursalon.in'
    );

    await addUser(client, s1, 'admin@glamoursalon.com', 'admin123', 'admin', 'Priya Sharma', '+91 98765 11110');
    await addUser(client, s1, 'customer@glamoursalon.com', 'customer123', 'customer', 'Anjali Mehta', '+91 87654 11111');

    const sv1_1 = await addService(client, s1, 'Haircut & Styling',   'Expert cut tailored to your face shape with premium finish',    45,  500,  'Hair');
    const sv1_2 = await addService(client, s1, 'Hair Colour & Highlights', 'Full colour or balayage with top-quality international brands', 120, 2500, 'Hair');
    const sv1_3 = await addService(client, s1, 'Blow Dry & Smoothening',   'Professional blow dry with keratin smoothening treatment',      60,  800,  'Hair');
    const sv1_4 = await addService(client, s1, 'Facial & Skin Treatment',  'Deep cleansing hydrating facial with serum & massage',          75, 1200,  'Skin');
    const sv1_5 = await addService(client, s1, 'Bridal Makeup Package',    'Complete bridal look with trial session included',             180, 8000,  'Makeup');

    await addStaff(client, s1, 'Alice Fernandez', 'alice@glamoursalon.com', 'Senior Stylist',
      '8 years experience in hair cutting and colouring. Specialises in balayage.',
      [sv1_1, sv1_2, sv1_3]);
    await addStaff(client, s1, 'Meena Rajesh', 'meena@glamoursalon.com', 'Beauty Therapist',
      'Certified skin therapist with expertise in facial treatments and bridal makeup.',
      [sv1_4, sv1_5]);

    /* ══════════════════════════════════════════════════════
       BUSINESS 2 — CITYMED CLINIC
    ══════════════════════════════════════════════════════ */
    const s2 = await addTenant(client,
      'CityMed Clinic', 'citymed-clinic', 'medical',
      'Your Health, Our Priority',
      'Multi-specialty outpatient clinic with experienced doctors and modern diagnostic facilities.',
      '+91 98765 22222', '45, Race Course Road, Coimbatore', 'appointments@citymed.in'
    );

    await addUser(client, s2, 'admin@citymed.com', 'admin123', 'admin', 'Dr. Ramesh Kumar', '+91 98765 22220');
    await addUser(client, s2, 'customer@citymed.com', 'customer123', 'customer', 'Suresh Babu', '+91 87654 22222');

    const sv2_1 = await addService(client, s2, 'General Consultation',     'Full body check-up with vitals & physician consultation',        30,  400,  'General');
    const sv2_2 = await addService(client, s2, 'Cardiology Check-up',      'ECG, BP monitoring & cardiologist consultation',                  60, 1500,  'Specialist');
    const sv2_3 = await addService(client, s2, 'Dermatology Consultation',  'Skin condition assessment & treatment plan by dermatologist',     45, 1200,  'Specialist');
    const sv2_4 = await addService(client, s2, 'Physiotherapy Session',     'Targeted physiotherapy for joint, back & sports injuries',       60,  800,  'Therapy');
    const sv2_5 = await addService(client, s2, 'Health Screening Package',  'Blood test, urine, ECG, BMI & doctor review — full screening',   90, 2500,  'Screening');

    await addStaff(client, s2, 'Dr. Kavitha Nair', 'kavitha@citymed.com', 'General Physician & Cardiologist',
      'MBBS, MD — 12 years clinical experience. Expert in preventive care and cardiac health.',
      [sv2_1, sv2_2, sv2_5], [1,2,3,4,5]);
    await addStaff(client, s2, 'Dr. Arjun Pillai', 'arjun@citymed.com', 'Dermatologist & Physiotherapist',
      'MD Dermatology, BPT — Specialist in skin disorders and sports physiotherapy.',
      [sv2_3, sv2_4, sv2_5], [1,2,3,4,6]);

    /* ══════════════════════════════════════════════════════
       BUSINESS 3 — FITZONE GYM
    ══════════════════════════════════════════════════════ */
    const s3 = await addTenant(client,
      'FitZone Gym', 'fitzone-gym', 'fitness',
      'Train Hard. Live Strong.',
      'State-of-the-art fitness centre with certified personal trainers and group classes.',
      '+91 98765 33333', '78, Avinashi Road, Coimbatore', 'train@fitzonegym.in'
    );

    await addUser(client, s3, 'admin@fitzone.com', 'admin123', 'admin', 'Coach Vikram Singh', '+91 98765 33330');
    await addUser(client, s3, 'customer@fitzone.com', 'customer123', 'customer', 'Karthik Rajan', '+91 87654 33333');

    const sv3_1 = await addService(client, s3, 'Personal Training Session', '1-on-1 customised workout with certified personal trainer',      60, 1200, 'Training');
    const sv3_2 = await addService(client, s3, 'Yoga & Meditation Class',   'Group yoga session for flexibility, mindfulness & stress relief', 60,  600, 'Wellness');
    const sv3_3 = await addService(client, s3, 'Zumba Dance Fitness',       'High-energy group Zumba class — burn 500+ calories!',            45,  500, 'Cardio');
    const sv3_4 = await addService(client, s3, 'Nutrition Consultation',    'Personalised diet plan with macro tracking by certified dietitian',45, 1000, 'Nutrition');
    const sv3_5 = await addService(client, s3, 'Body Composition Analysis', 'Full InBody scan + trainer review + 30-day fitness roadmap',      60, 1500, 'Assessment');

    await addStaff(client, s3, 'Trainer Deepa Krishnan', 'deepa@fitzone.com', 'Personal Trainer & Yoga Instructor',
      'ACE-certified trainer with 7 years experience. Specialises in weight loss & yoga.',
      [sv3_1, sv3_2, sv3_5]);
    await addStaff(client, s3, 'Trainer Ravi Shankar', 'ravi@fitzone.com', 'Fitness Coach & Dietitian',
      'ACSM-certified coach and registered dietitian. Expert in muscle building & sports nutrition.',
      [sv3_1, sv3_3, sv3_4, sv3_5]);

    await client.query('COMMIT');

    console.log('\n✅  Seed complete!\n');
    console.log('══════════════════════════════════════════════════════');
    console.log('  💇  GLAMOUR SALON    → slug: glamour-salon');
    console.log('       Admin    → admin@glamoursalon.com / admin123');
    console.log('       Customer → customer@glamoursalon.com / customer123');
    console.log('');
    console.log('  🏥  CITYMED CLINIC   → slug: citymed-clinic');
    console.log('       Admin    → admin@citymed.com / admin123');
    console.log('       Customer → customer@citymed.com / customer123');
    console.log('');
    console.log('  💪  FITZONE GYM      → slug: fitzone-gym');
    console.log('       Admin    → admin@fitzone.com / admin123');
    console.log('       Customer → customer@fitzone.com / customer123');
    console.log('══════════════════════════════════════════════════════\n');

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌  Seed failed:', err.message);
    process.exit(1);
  } finally { client.release(); pool.end(); }
};

seed();
