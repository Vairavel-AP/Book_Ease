const router = require('express').Router();
const pool   = require('../db/pool');
const { auth, requireRole } = require('../middleware/auth');
const { sendBookingConfirmation, sendCancellationEmail, sendAdminAlert } = require('../middleware/mailer');

const bookingQuery = (extra = '') => `
  SELECT b.*,
         u.full_name  AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
         sv.name      AS service_name,  sv.duration_mins, sv.price, sv.category,
         st.full_name AS staff_name,    st.title AS staff_title,
         t.name       AS business_name, t.business_type
  FROM bookings b
  JOIN users    u  ON u.id  = b.user_id
  JOIN services sv ON sv.id = b.service_id
  JOIN staff    st ON st.id = b.staff_id
  JOIN tenants  t  ON t.id  = b.tenant_id
  WHERE b.tenant_id = $1 ${extra}
  ORDER BY b.starts_at DESC`;

router.get('/', auth, async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const { rows } = await pool.query(
    bookingQuery(!isAdmin ? 'AND b.user_id = $2' : ''),
    isAdmin ? [req.user.tenantId] : [req.user.tenantId, req.user.userId]
  );
  res.json(rows);
});

router.get('/:id', auth, async (req, res) => {
  const { rows } = await pool.query(bookingQuery('AND b.id = $2'), [req.user.tenantId, req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
});

router.post('/', auth, async (req, res) => {
  const { staffId, serviceId, startsAt, notes } = req.body;
  if (!staffId || !serviceId || !startsAt)
    return res.status(400).json({ error: 'staffId, serviceId and startsAt required' });

  const conflict = await pool.query(
    `SELECT id FROM bookings
     WHERE staff_id=$1 AND status NOT IN ('cancelled')
       AND starts_at < $2::timestamptz + (SELECT duration_mins*interval '1 minute' FROM services WHERE id=$3)
       AND starts_at + (SELECT duration_mins*interval '1 minute' FROM services WHERE id=$3) > $2::timestamptz`,
    [staffId, startsAt, serviceId]
  );
  if (conflict.rows.length) return res.status(409).json({ error: 'This slot is already booked. Please choose another.' });

  const svc    = await pool.query(`SELECT duration_mins FROM services WHERE id=$1`, [serviceId]);
  const dur    = svc.rows[0]?.duration_mins || 60;
  const endsAt = new Date(new Date(startsAt).getTime() + dur * 60000).toISOString();

  const { rows } = await pool.query(
    `INSERT INTO bookings (tenant_id,user_id,staff_id,service_id,starts_at,ends_at,notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [req.user.tenantId, req.user.userId, staffId, serviceId, startsAt, endsAt, notes]
  );
  const booking = rows[0];

  // Emails (non-blocking)
  try {
    const d = await pool.query(
      `SELECT u.full_name,u.email,sv.name AS svc,sv.duration_mins,sv.price,
              st.full_name AS staff, t.name AS biz, t.business_type,
              (SELECT email FROM users WHERE tenant_id=b.tenant_id AND role='admin' LIMIT 1) AS admin_email
       FROM bookings b
       JOIN users u ON u.id=b.user_id JOIN services sv ON sv.id=b.service_id
       JOIN staff st ON st.id=b.staff_id JOIN tenants t ON t.id=b.tenant_id
       WHERE b.id=$1`,
      [booking.id]
    );
    const x = d.rows[0];
    if (x) {
      await sendBookingConfirmation({ to:x.email, customerName:x.full_name, serviceName:x.svc, staffName:x.staff, startsAt:booking.starts_at, duration:x.duration_mins, price:x.price, bookingId:booking.id, businessName:x.biz, businessType:x.business_type });
      if (x.admin_email) await sendAdminAlert({ to:x.admin_email, customerName:x.full_name, customerEmail:x.email, serviceName:x.svc, staffName:x.staff, startsAt:booking.starts_at, price:x.price, businessName:x.biz });
    }
  } catch (e) { console.warn('⚠️  Email not sent:', e.message); }

  res.status(201).json(booking);
});

router.patch('/:id/status', auth, async (req, res) => {
  const { status, cancellationReason } = req.body;
  if (!['pending','confirmed','cancelled','completed','no_show'].includes(status))
    return res.status(400).json({ error: 'Invalid status' });

  const isAdmin = req.user.role === 'admin';
  const params  = isAdmin
    ? [status, cancellationReason, req.params.id, req.user.tenantId]
    : [status, cancellationReason, req.params.id, req.user.tenantId, req.user.userId];

  const { rows } = await pool.query(
    `UPDATE bookings SET status=$1,cancellation_reason=$2
     WHERE id=$3 AND tenant_id=$4 ${!isAdmin ? 'AND user_id=$5' : ''} RETURNING *`,
    params
  );
  if (!rows[0]) return res.status(404).json({ error: 'Not found' });

  if (status === 'cancelled') {
    try {
      const d = await pool.query(
        `SELECT u.email,u.full_name,sv.name AS svc,b.starts_at,t.name AS biz
         FROM bookings b JOIN users u ON u.id=b.user_id JOIN services sv ON sv.id=b.service_id JOIN tenants t ON t.id=b.tenant_id
         WHERE b.id=$1`, [rows[0].id]
      );
      const x = d.rows[0];
      if (x) await sendCancellationEmail({ to:x.email, customerName:x.full_name, serviceName:x.svc, startsAt:x.starts_at, businessName:x.biz });
    } catch (e) { console.warn('⚠️  Cancellation email not sent:', e.message); }
  }
  res.json(rows[0]);
});

router.delete('/:id', auth, requireRole('admin'), async (req, res) => {
  await pool.query(`DELETE FROM bookings WHERE id=$1 AND tenant_id=$2`, [req.params.id, req.user.tenantId]);
  res.json({ success: true });
});

module.exports = router;
