const router = require('express').Router();
const pool = require('../db/pool');
const { auth, requireRole } = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const params = isAdmin ? [req.user.tenantId] : [req.user.tenantId, req.user.userId];
  const { rows } = await pool.query(
    `SELECT b.*,
            u.full_name AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
            sv.name AS service_name, sv.duration_mins, sv.price, sv.category,
            st.full_name AS staff_name, st.title AS staff_title,
            p.status AS payment_status, p.amount AS payment_amount, p.stripe_payment_intent
     FROM bookings b
     JOIN users u    ON u.id=b.user_id
     JOIN services sv ON sv.id=b.service_id
     JOIN staff st   ON st.id=b.staff_id
     LEFT JOIN payments p ON p.booking_id=b.id
     WHERE b.tenant_id=$1 ${!isAdmin ? 'AND b.user_id=$2' : ''}
     ORDER BY b.starts_at DESC`,
    params
  );
  res.json(rows);
});

router.get('/:id', auth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT b.*,
            u.full_name AS customer_name, u.email AS customer_email,
            sv.name AS service_name, sv.duration_mins, sv.price,
            st.full_name AS staff_name,
            p.status AS payment_status, p.amount AS payment_amount, p.stripe_payment_intent, p.stripe_client_secret
     FROM bookings b
     JOIN users u ON u.id=b.user_id
     JOIN services sv ON sv.id=b.service_id
     JOIN staff st ON st.id=b.staff_id
     LEFT JOIN payments p ON p.booking_id=b.id
     WHERE b.id=$1 AND b.tenant_id=$2`,
    [req.params.id, req.user.tenantId]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
});

// Create booking (payment intent created separately)
router.post('/', auth, async (req, res) => {
  const { staffId, serviceId, startsAt, notes } = req.body;
  if (!staffId || !serviceId || !startsAt)
    return res.status(400).json({ error: 'staffId, serviceId, startsAt required' });

  const conflict = await pool.query(
    `SELECT id FROM bookings
     WHERE staff_id=$1 AND status NOT IN ('cancelled')
       AND starts_at < $2::timestamptz + (SELECT duration_mins*interval '1 minute' FROM services WHERE id=$3)
       AND starts_at + (SELECT duration_mins*interval '1 minute' FROM services WHERE id=$3) > $2::timestamptz`,
    [staffId, startsAt, serviceId]
  );
  if (conflict.rows.length) return res.status(409).json({ error: 'This slot is already taken' });

  const svcRes = await pool.query(`SELECT duration_mins FROM services WHERE id=$1`, [serviceId]);
  const dur = svcRes.rows[0]?.duration_mins || 60;
  const endsAt = new Date(new Date(startsAt).getTime() + dur * 60000).toISOString();

  const { rows } = await pool.query(
    `INSERT INTO bookings (tenant_id,user_id,staff_id,service_id,starts_at,ends_at,notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [req.user.tenantId, req.user.userId, staffId, serviceId, startsAt, endsAt, notes]
  );
  res.status(201).json(rows[0]);
});

// Update status
router.patch('/:id/status', auth, async (req, res) => {
  const { status, cancellationReason } = req.body;
  const valid = ['pending','confirmed','cancelled','completed','no_show'];
  if (!valid.includes(status)) return res.status(400).json({ error: `Invalid status` });

  const isAdmin = req.user.role === 'admin';
  const params = isAdmin
    ? [status, cancellationReason, req.params.id, req.user.tenantId]
    : [status, cancellationReason, req.params.id, req.user.tenantId, req.user.userId];

  const { rows } = await pool.query(
    `UPDATE bookings SET status=$1, cancellation_reason=$2
     WHERE id=$3 AND tenant_id=$4 ${!isAdmin ? 'AND user_id=$5' : ''} RETURNING *`,
    params
  );
  if (!rows[0]) return res.status(404).json({ error: 'Not found or not editable' });
  res.json(rows[0]);
});

module.exports = router;
