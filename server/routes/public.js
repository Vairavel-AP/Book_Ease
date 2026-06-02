const router = require('express').Router();
const pool = require('../db/pool');

// GET /api/public/:slug/services
router.get('/:slug/services', async (req, res) => {
  const tenant = await pool.query(`SELECT id, name FROM tenants WHERE slug=$1`, [req.params.slug]);
  if (!tenant.rows[0]) return res.status(404).json({ error: 'Business not found' });

  const { rows } = await pool.query(
    `SELECT id, name, duration_mins, price FROM services
     WHERE tenant_id=$1 AND is_active=true ORDER BY name`,
    [tenant.rows[0].id]
  );
  res.json({ tenant: tenant.rows[0], services: rows });
});

// GET /api/public/:slug/slots?serviceId=&date=YYYY-MM-DD
router.get('/:slug/slots', async (req, res) => {
  const { serviceId, date } = req.query;
  if (!serviceId || !date) return res.status(400).json({ error: 'serviceId and date required' });

  const tenant = await pool.query(`SELECT id FROM tenants WHERE slug=$1`, [req.params.slug]);
  if (!tenant.rows[0]) return res.status(404).json({ error: 'Business not found' });
  const tenantId = tenant.rows[0].id;

  const jsDate = new Date(date + 'T00:00:00');
  const dayOfWeek = jsDate.getDay();

  // Fetch staff who offer this service and work this day
  const staffAvail = await pool.query(
    `SELECT s.id AS staff_id, s.full_name, a.start_time, a.end_time,
            sv.duration_mins
     FROM staff s
     JOIN staff_services ss ON ss.staff_id = s.id AND ss.service_id = $1
     JOIN availability a ON a.staff_id = s.id AND a.day_of_week = $2
     JOIN services sv ON sv.id = $1
     WHERE s.tenant_id = $3 AND s.is_active = true`,
    [serviceId, dayOfWeek, tenantId]
  );

  // For each staff member, compute free slots
  const allSlots = [];
  for (const row of staffAvail.rows) {
    const durationMs = row.duration_mins * 60 * 1000;

    // Existing bookings that day for this staff
    const booked = await pool.query(
      `SELECT starts_at FROM bookings
       WHERE staff_id=$1 AND status NOT IN ('cancelled')
         AND starts_at::date = $2::date`,
      [row.staff_id, date]
    );
    const bookedTimes = booked.rows.map(b => new Date(b.starts_at).getTime());

    // Build slots from availability window
    const [sh, sm] = row.start_time.split(':').map(Number);
    const [eh, em] = row.end_time.split(':').map(Number);
    const windowStart = new Date(`${date}T${row.start_time}:00`);
    const windowEnd   = new Date(`${date}T${row.end_time}:00`);

    let cursor = windowStart.getTime();
    while (cursor + durationMs <= windowEnd.getTime()) {
      const isConflict = bookedTimes.some(b => cursor < b + durationMs && cursor + durationMs > b);
      if (!isConflict) {
        allSlots.push({
          staffId: row.staff_id,
          staffName: row.full_name,
          startsAt: new Date(cursor).toISOString(),
        });
      }
      cursor += 30 * 60 * 1000; // 30-min increments
    }
  }

  res.json(allSlots.sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt)));
});

module.exports = router;
