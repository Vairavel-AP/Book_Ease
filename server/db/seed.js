const pool = require('./pool');
const bcrypt = require('bcryptjs');

const seed = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const businesses = [
      { name: 'Glamour Salon',       slug: 'glamour-salon',    type: 'salon',       desc: 'Premium hair & beauty salon' },
      { name: 'CityMed Clinic',      slug: 'citymed-clinic',   type: 'medical',     desc: 'General & specialist medical care' },
      { name: 'FitZone Gym',         slug: 'fitzone-gym',      type: 'fitness',     desc: 'Personal training & fitness classes' },
      { name: 'Serenity Spa',        slug: 'serenity-spa',     type: 'spa',         desc: 'Luxury wellness & relaxation' },
      { name: 'ProConsult',          slug: 'pro-consult',      type: 'consulting',  desc: 'Business & legal consulting' },
    ];

    const tenantIds = {};
    for (const b of businesses) {
      const r = await client.query(`
        INSERT INTO tenants (name, slug, business_type, description)
        VALUES ($1,$2,$3,$4)
        ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name
        RETURNING id`, [b.name, b.slug, b.type, b.desc]);
      tenantIds[b.slug] = r.rows[0].id;
    }

    // Demo: Glamour Salon full setup
    const tid = tenantIds['glamour-salon'];
    const adminHash = await bcrypt.hash('admin123', 10);
    const custHash  = await bcrypt.hash('customer123', 10);

    await client.query(`
      INSERT INTO users (tenant_id, email, password_hash, role, full_name, phone)
      VALUES ($1,'admin@glamour.com',$2,'admin','Priya Sharma','+91 98765 43210')
      ON CONFLICT (tenant_id,email) DO NOTHING`, [tid, adminHash]);

    await client.query(`
      INSERT INTO users (tenant_id, email, password_hash, role, full_name, phone)
      VALUES ($1,'customer@example.com',$2,'customer','Rahul Verma','+91 87654 32109')
      ON CONFLICT (tenant_id,email) DO NOTHING`, [tid, custHash]);

    const services = [
      ['Haircut & Styling', 'Expert cut tailored to your face shape', 45, 500, 'Hair'],
      ['Hair Colour',       'Full colour with premium products',       120, 2500, 'Hair'],
      ['Blow Dry',          'Professional blow dry & finish',          30,  400, 'Hair'],
      ['Facial Treatment',  'Deep cleansing & rejuvenating facial',    60, 1200, 'Skin'],
      ['Manicure',          'Classic manicure with nail polish',       45,  600, 'Nails'],
    ];

    const serviceIds = [];
    for (const [name, desc, dur, price, cat] of services) {
      const r = await client.query(`
        INSERT INTO services (tenant_id, name, description, duration_mins, price, category)
        VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`, [tid, name, desc, dur, price, cat]);
      serviceIds.push(r.rows[0].id);
    }

    const staffMembers = [
      ['Alice Fernandez', 'alice@glamour.com', '+91 77777 11111', 'Senior Stylist',  'Expert in cuts & colour'],
      ['Bob Mathew',      'bob@glamour.com',   '+91 77777 22222', 'Beauty Therapist', 'Specialist in skin & nails'],
    ];

    for (let i = 0; i < staffMembers.length; i++) {
      const [name, email, phone, title, bio] = staffMembers[i];
      const r = await client.query(`
        INSERT INTO staff (tenant_id, full_name, email, phone, title, bio)
        VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`, [tid, name, email, phone, title, bio]);
      const staffId = r.rows[0].id;

      // Assign services
      const assignedServices = i === 0 ? serviceIds.slice(0, 3) : serviceIds.slice(3);
      for (const svcId of assignedServices) {
        await client.query(`
          INSERT INTO staff_services (staff_id, service_id) VALUES ($1,$2)
          ON CONFLICT DO NOTHING`, [staffId, svcId]);
      }

      // Mon-Sat 9am-6pm
      for (let day = 1; day <= 6; day++) {
        await client.query(`
          INSERT INTO availability (staff_id, day_of_week, start_time, end_time)
          VALUES ($1,$2,'09:00','18:00')`, [staffId, day]);
      }
    }

    await client.query('COMMIT');
    console.log('✅  Seed complete\n');
    console.log('  Tenant slug  → glamour-salon');
    console.log('  Admin        → admin@glamour.com / admin123');
    console.log('  Customer     → customer@example.com / customer123');
    console.log('  Public page  → http://localhost:3000/book/glamour-salon\n');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌  Seed failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    pool.end();
  }
};

seed();
