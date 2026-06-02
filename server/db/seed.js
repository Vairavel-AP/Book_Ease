const pool = require('./pool');
const bcrypt = require('bcryptjs');

const seed = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Tenant
    const tenantRes = await client.query(`
      INSERT INTO tenants (name, slug, plan)
      VALUES ('Demo Salon', 'demo-salon', 'pro')
      ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
      RETURNING id`);
    const tenantId = tenantRes.rows[0].id;

    // Admin user
    const adminHash = await bcrypt.hash('admin123', 10);
    await client.query(`
      INSERT INTO users (tenant_id, email, password_hash, role, full_name)
      VALUES ($1, 'admin@demosalon.com', $2, 'admin', 'Salon Admin')
      ON CONFLICT (tenant_id, email) DO NOTHING`,
      [tenantId, adminHash]);

    // Customer user
    const custHash = await bcrypt.hash('customer123', 10);
    await client.query(`
      INSERT INTO users (tenant_id, email, password_hash, role, full_name)
      VALUES ($1, 'customer@example.com', $2, 'customer', 'Jane Doe')
      ON CONFLICT (tenant_id, email) DO NOTHING`,
      [tenantId, custHash]);

    // Services
    const s1 = await client.query(`
      INSERT INTO services (tenant_id, name, duration_mins, price)
      VALUES ($1, 'Haircut', 45, 30.00) RETURNING id`, [tenantId]);
    const s2 = await client.query(`
      INSERT INTO services (tenant_id, name, duration_mins, price)
      VALUES ($1, 'Hair Colour', 120, 80.00) RETURNING id`, [tenantId]);
    const s3 = await client.query(`
      INSERT INTO services (tenant_id, name, duration_mins, price)
      VALUES ($1, 'Blow Dry', 30, 20.00) RETURNING id`, [tenantId]);

    // Staff
    const st1 = await client.query(`
      INSERT INTO staff (tenant_id, full_name, email)
      VALUES ($1, 'Alice Smith', 'alice@demosalon.com') RETURNING id`, [tenantId]);
    const st2 = await client.query(`
      INSERT INTO staff (tenant_id, full_name, email)
      VALUES ($1, 'Bob Jones', 'bob@demosalon.com') RETURNING id`, [tenantId]);

    const sid1 = s1.rows[0].id, sid2 = s2.rows[0].id, sid3 = s3.rows[0].id;
    const stid1 = st1.rows[0].id, stid2 = st2.rows[0].id;

    // Staff ↔ Services
    for (const [st, sv] of [[stid1,sid1],[stid1,sid2],[stid1,sid3],[stid2,sid1],[stid2,sid3]]) {
      await client.query(`
        INSERT INTO staff_services (staff_id, service_id) VALUES ($1,$2)
        ON CONFLICT DO NOTHING`, [st, sv]);
    }

    // Availability (Mon–Fri 09:00–17:00 = days 1–5)
    for (const stid of [stid1, stid2]) {
      for (let day = 1; day <= 5; day++) {
        await client.query(`
          INSERT INTO availability (staff_id, day_of_week, start_time, end_time)
          VALUES ($1,$2,'09:00','17:00')`, [stid, day]);
      }
    }

    await client.query('COMMIT');
    console.log('✅  Seed complete');
    console.log('   Admin  → admin@demosalon.com   / admin123');
    console.log('   Customer → customer@example.com / customer123');
    console.log('   Tenant slug → demo-salon');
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
