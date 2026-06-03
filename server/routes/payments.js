const router = require('express').Router();
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');
const { sendBookingConfirmation } = require('../middleware/mailer');

let stripe;
try {
  stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
} catch {
  console.warn('⚠️  Stripe not configured. Set STRIPE_SECRET_KEY in .env');
}

// POST /api/payments/create-intent  — create Stripe PaymentIntent for a booking
router.post('/create-intent', auth, async (req, res) => {
  if (!stripe) return res.status(503).json({ error: 'Payment gateway not configured' });
  const { bookingId } = req.body;
  if (!bookingId) return res.status(400).json({ error: 'bookingId required' });

  const bRes = await pool.query(
    `SELECT b.*,sv.name AS service_name,sv.price,st.full_name AS staff_name,
            u.full_name AS customer_name,u.email AS customer_email
     FROM bookings b
     JOIN services sv ON sv.id=b.service_id
     JOIN staff st ON st.id=b.staff_id
     JOIN users u ON u.id=b.user_id
     WHERE b.id=$1 AND b.tenant_id=$2 AND b.user_id=$3`,
    [bookingId, req.user.tenantId, req.user.userId]
  );
  const booking = bRes.rows[0];
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  // Check if already paid
  const existingPayment = await pool.query(
    `SELECT * FROM payments WHERE booking_id=$1 AND status='paid'`, [bookingId]
  );
  if (existingPayment.rows[0]) return res.status(409).json({ error: 'Already paid' });

  const amountPaise = Math.round(Number(booking.price) * 100); // INR in paise

  const intent = await stripe.paymentIntents.create({
    amount: amountPaise,
    currency: 'inr',
    metadata: { bookingId, tenantId: req.user.tenantId },
    description: `${booking.service_name} with ${booking.staff_name}`,
    receipt_email: booking.customer_email,
  });

  // Upsert payment record
  await pool.query(
    `INSERT INTO payments (booking_id,tenant_id,amount,stripe_payment_intent,stripe_client_secret)
     VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (stripe_payment_intent) DO NOTHING`,
    [bookingId, req.user.tenantId, booking.price, intent.id, intent.client_secret]
  );

  res.json({ clientSecret: intent.client_secret, amount: booking.price, bookingId });
});

// POST /api/payments/confirm  — called after Stripe confirms payment on frontend
router.post('/confirm', auth, async (req, res) => {
  if (!stripe) return res.status(503).json({ error: 'Payment gateway not configured' });
  const { paymentIntentId } = req.body;
  if (!paymentIntentId) return res.status(400).json({ error: 'paymentIntentId required' });

  const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
  if (intent.status !== 'succeeded') return res.status(400).json({ error: 'Payment not successful' });

  const pRes = await pool.query(
    `UPDATE payments SET status='paid', paid_at=now()
     WHERE stripe_payment_intent=$1 RETURNING *`,
    [paymentIntentId]
  );
  const payment = pRes.rows[0];
  if (!payment) return res.status(404).json({ error: 'Payment record not found' });

  // Confirm booking
  await pool.query(`UPDATE bookings SET status='confirmed' WHERE id=$1`, [payment.booking_id]);

  // Send confirmation email
  try {
    const details = await pool.query(
      `SELECT b.starts_at,sv.name AS service_name,st.full_name AS staff_name,
              u.full_name AS customer_name,u.email AS customer_email,p.amount
       FROM bookings b
       JOIN services sv ON sv.id=b.service_id
       JOIN staff st ON st.id=b.staff_id
       JOIN users u ON u.id=b.user_id
       JOIN payments p ON p.booking_id=b.id
       WHERE b.id=$1`, [payment.booking_id]
    );
    const d = details.rows[0];
    if (d) await sendBookingConfirmation({
      to: d.customer_email,
      customerName: d.customer_name,
      serviceName: d.service_name,
      staffName: d.staff_name,
      startsAt: d.starts_at,
      amount: d.amount,
      bookingId: payment.booking_id,
    });
  } catch (mailErr) { console.warn('Email error:', mailErr.message); }

  res.json({ success: true, bookingId: payment.booking_id });
});

// POST /api/payments/refund  — admin refund
router.post('/refund', auth, async (req, res) => {
  if (!stripe) return res.status(503).json({ error: 'Payment gateway not configured' });
  const { bookingId } = req.body;
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });

  const pRes = await pool.query(
    `SELECT * FROM payments WHERE booking_id=$1 AND status='paid'`, [bookingId]
  );
  const payment = pRes.rows[0];
  if (!payment) return res.status(404).json({ error: 'No paid payment found' });

  await stripe.refunds.create({ payment_intent: payment.stripe_payment_intent });

  await pool.query(`UPDATE payments SET status='refunded', refunded_at=now() WHERE id=$1`, [payment.id]);
  await pool.query(`UPDATE bookings SET status='cancelled' WHERE id=$1`, [bookingId]);

  res.json({ success: true });
});

// GET /api/payments/booking/:bookingId
router.get('/booking/:bookingId', auth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT p.*FROM payments p
     JOIN bookings b ON b.id=p.booking_id
     WHERE p.booking_id=$1 AND b.tenant_id=$2`,
    [req.params.bookingId, req.user.tenantId]
  );
  res.json(rows[0] || null);
});

module.exports = router;
