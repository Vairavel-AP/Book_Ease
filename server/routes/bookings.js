const router = require('express').Router();
const pool = require('../db/pool');
const { auth, requireRole } = require('../middleware/auth');
const { sendBookingConfirmation } = require('../middleware/mailer');

// GET /api/bookings
router.get('/', auth, async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const params = isAdmin
    ? [req.user.tenantId]
    : [req.user.tenantId, req.user.userId];

  const { rows } = await pool.query(
    `SELECT b.id, b.starts_at, b.status, b.notes, b.created_at,
            u.full_name AS customer_name, u.email AS customer_email,
            sv.name AS service_name, sv.duration_mins, sv.price,
            st.full_name AS staff_name
     FROM bookings b
     JOIN users u    ON u.id = b.user_id
     JOIN services sv ON sv.id = b.service_id
     JOIN staff st   ON st.id = b.staff_id
     WHERE b.tenant_id = $1 ${!isAdmin ? 'AND b.user_id = $2' : ''}
     ORDER BY b.starts_at DESC`,
    params
  );
  res.json(rows);
});

// POST /api/bookings
router.post('/', auth, async (req, res) => {
  const { staffId, serviceId, startsAt, notes } = req.body;
  if (!staffId || !serviceId || !startsAt)
    return res.status(400).json({ error: 'staffId, serviceId and startsAt required' });

  // Conflict check
  const conflict = await pool.query(
    `SELECT id FROM bookings
     WHERE staff_id = $1
       AND status NOT IN ('cancelled')
       AND starts_at < $2::timestamptz + (SELECT duration_mins * interval '1 minute' FROM services WHERE id = $3)
       AND starts_at + (SELECT duration_mins * interval '1 minute' FROM services WHERE id = $3) > $2::timestamptz`,
    [staffId, startsAt, serviceId]
  );
  if (conflict.rows.length)
    return res.status(409).json({ error: 'This time slot is already booked' });

  const { rows } = await pool.query(
    `INSERT INTO bookings (tenant_id, user_id, staff_id, service_id, starts_at, notes)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [req.user.tenantId, req.user.userId, staffId, serviceId, startsAt, notes]
  );
  const booking = rows[0];

  // Send confirmation email (non-blocking)
  try {
    const detail = await pool.query(
      `SELECT u.full_name, u.email, sv.name AS service_name, st.full_name AS staff_name
       FROM bookings b
       JOIN users u ON u.id = b.user_id
       JOIN services sv ON sv.id = b.service_id
       JOIN staff st ON st.id = b.staff_id
       WHERE b.id = $1`, [booking.id]
    );
    const d = detail.rows[0];
    await sendBookingConfirmation({
      to: d.email,
      customerName: d.full_name,
      serviceName: d.service_name,
      staffName: d.staff_name,
      startsAt: booking.starts_at,
    });
  } catch (mailErr) {
    console.warn('Email not sent:', mailErr.message);
  }

  res.status(201).json(booking);
});

// PATCH /api/bookings/:id/status
router.patch('/:id/status', auth, async (req, res) => {
  const { status } = req.body;
  const allowed = ['pending', 'confirmed', 'cancelled', 'completed'];
  if (!allowed.includes(status))
    return res.status(400).json({ error: `status must be one of: ${allowed.join(', ')}` });

  // Customers can only cancel their own booking
  const isAdmin = req.user.role === 'admin';
  const query = isAdmin
    ? `UPDATE bookings SET status=$1 WHERE id=$2 AND tenant_id=$3 RETURNING *`
    : `UPDATE bookings SET status=$1 WHERE id=$2 AND tenant_id=$3 AND user_id=$4 AND status='pending' RETURNING *`;
  const params = isAdmin
    ? [status, req.params.id, req.user.tenantId]
    : [status, req.params.id, req.user.tenantId, req.user.userId];

  const { rows } = await pool.query(query, params);
  if (!rows[0]) return res.status(404).json({ error: 'Booking not found or not editable' });
  res.json(rows[0]);
});

// DELETE /api/bookings/:id (admin only, hard delete)
router.delete('/:id', auth, requireRole('admin'), async (req, res) => {
  await pool.query(
    `DELETE FROM bookings WHERE id=$1 AND tenant_id=$2`,
    [req.params.id, req.user.tenantId]
  );
  res.json({ success: true });
});

module.exports = router;
