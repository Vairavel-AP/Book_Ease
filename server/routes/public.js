const router = require('express').Router();
const pool = require('../db/pool');

// GET /api/public/businesses — list all businesses by type
router.get('/businesses', async (req, res) => {
  const { type } = req.query;
  const params = type ? [type] : [];
  const { rows } = await pool.query(
    `SELECT id,name,slug,business_type,description,phone,address FROM tenants
     ${type ? 'WHERE business_type=$1' : ''} ORDER BY name`,
    params
  );
  res.json(rows);
});

// GET /api/public/:slug — business info
router.get('/:slug', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id,name,slug,business_type,description,phone,address FROM tenants WHERE slug=$1`,
    [req.params.slug]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Business not found' });
  res.json(rows[0]);
});

// GET /api/public/:slug/services
router.get('/:slug/services', async (req, res) => {
  const t = await pool.query(`SELECT id FROM tenants WHERE slug=$1`, [req.params.slug]);
  if (!t.rows[0]) return res.status(404).json({ error: 'Not found' });
  const { rows } = await pool.query(
    `SELECT id,name,description,duration_mins,price,category FROM services
     WHERE tenant_id=$1 AND is_active=true ORDER BY category,name`,
    [t.rows[0].id]
  );
  res.json(rows);
});

// GET /api/public/:slug/staff?serviceId=
router.get('/:slug/staff', async (req, res) => {
  const { serviceId } = req.query;
  const t = await pool.query(`SELECT id FROM tenants WHERE slug=$1`, [req.params.slug]);
  if (!t.rows[0]) return res.status(404).json({ error: 'Not found' });
  const params = [t.rows[0].id];
  let join = '';
  if (serviceId) { join = `JOIN staff_services ss ON ss.staff_id=s.id AND ss.service_id=$2`; params.push(serviceId); }
  const { rows } = await pool.query(
    `SELECT DISTINCT s.id,s.full_name,s.title,s.bio FROM staff s ${join}
     WHERE s.tenant_id=$1 AND s.is_active=true ORDER BY s.full_name`,
    params
  );
  res.json(rows);
});

// GET /api/public/:slug/slots?serviceId=&date=YYYY-MM-DD
router.get('/:slug/slots', async (req, res) => {
  const { serviceId, date } = req.query;
  if (!serviceId || !date) return res.status(400).json({ error: 'serviceId and date required' });

  const t = await pool.query(`SELECT id FROM tenants WHERE slug=$1`, [req.params.slug]);
  if (!t.rows[0]) return res.status(404).json({ error: 'Not found' });
  const tenantId = t.rows[0].id;

  const dayOfWeek = new Date(date + 'T12:00:00').getDay();

  const staffAvail = await pool.query(
    `SELECT s.id AS staff_id,s.full_name,s.title,a.start_time,a.end_time,sv.duration_mins
     FROM staff s
     JOIN staff_services ss ON ss.staff_id=s.id AND ss.service_id=$1
     JOIN availability a ON a.staff_id=s.id AND a.day_of_week=$2
     JOIN services sv ON sv.id=$1
     WHERE s.tenant_id=$3 AND s.is_active=true`,
    [serviceId, dayOfWeek, tenantId]
  );

  const allSlots = [];
  for (const row of staffAvail.rows) {
    const durationMs = row.duration_mins * 60 * 1000;
    const booked = await pool.query(
      `SELECT starts_at,ends_at FROM bookings
       WHERE staff_id=$1 AND status NOT IN ('cancelled')
         AND starts_at::date=$2::date`,
      [row.staff_id, date]
    );
    const bookedRanges = booked.rows.map(b => ({
      start: new Date(b.starts_at).getTime(),
      end: new Date(b.ends_at || new Date(b.starts_at).getTime() + durationMs).getTime(),
    }));

    const windowStart = new Date(`${date}T${row.start_time}`).getTime();
    const windowEnd   = new Date(`${date}T${row.end_time}`).getTime();
    let cursor = windowStart;

    while (cursor + durationMs <= windowEnd) {
      const conflict = bookedRanges.some(b => cursor < b.end && cursor + durationMs > b.start);
      const isPast = cursor < Date.now();
      if (!conflict && !isPast) {
        allSlots.push({
          staffId:   row.staff_id,
          staffName: row.full_name,
          staffTitle: row.title,
          startsAt:  new Date(cursor).toISOString(),
        });
      }
      cursor += 30 * 60 * 1000;
    }
  }

  res.json(allSlots.sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt)));
});

module.exports = router;
