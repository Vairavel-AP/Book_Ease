const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const pool   = require('../db/pool');
const { auth } = require('../middleware/auth');

const sign = (user, tenantId) =>
  jwt.sign({ userId: user.id, tenantId, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

// GET /api/auth/businesses — list all businesses for login/register picker
router.get('/businesses', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, name, slug, business_type, tagline, description, phone, address FROM tenants ORDER BY name`
  );
  res.json(rows);
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { tenantSlug, email, password, fullName, phone, role = 'customer' } = req.body;
  if (!tenantSlug || !email || !password || !fullName)
    return res.status(400).json({ error: 'All fields are required' });
  if (!['admin', 'customer'].includes(role))
    return res.status(400).json({ error: 'Role must be admin or customer' });
  try {
    const t = await pool.query(`SELECT id FROM tenants WHERE slug=$1`, [tenantSlug]);
    if (!t.rows[0]) return res.status(404).json({ error: 'Business not found' });
    const tenantId = t.rows[0].id;
    const hash = await bcrypt.hash(password, 10);
    const u = await pool.query(
      `INSERT INTO users (tenant_id,email,password_hash,full_name,phone,role)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id,email,role,full_name,phone`,
      [tenantId, email, hash, fullName, phone, role]
    );
    res.status(201).json({ token: sign(u.rows[0], tenantId), user: u.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email already registered for this business' });
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { tenantSlug, email, password } = req.body;
  if (!tenantSlug || !email || !password)
    return res.status(400).json({ error: 'All fields required' });
  try {
    const r = await pool.query(
      `SELECT u.*,t.id AS tid,t.name AS tname,t.slug,t.business_type,t.tagline
       FROM users u JOIN tenants t ON t.id=u.tenant_id
       WHERE u.email=$1 AND t.slug=$2`,
      [email, tenantSlug]
    );
    const u = r.rows[0];
    if (!u || !(await bcrypt.compare(password, u.password_hash)))
      return res.status(401).json({ error: 'Invalid email or password' });
    res.json({
      token: sign(u, u.tid),
      user:   { id: u.id, email: u.email, role: u.role, fullName: u.full_name, phone: u.phone },
      tenant: { id: u.tid, name: u.tname, slug: u.slug, type: u.business_type, tagline: u.tagline },
    });
  } catch { res.status(500).json({ error: 'Server error' }); }
});

// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
  const r = await pool.query(
    `SELECT u.id,u.email,u.role,u.full_name,u.phone,
            t.id AS tid,t.name AS tname,t.slug,t.business_type,t.tagline,t.description,t.phone AS tphone,t.address,t.email AS temail
     FROM users u JOIN tenants t ON t.id=u.tenant_id WHERE u.id=$1`,
    [req.user.userId]
  );
  if (!r.rows[0]) return res.status(404).json({ error: 'Not found' });
  const d = r.rows[0];
  res.json({
    user:   { id: d.id, email: d.email, role: d.role, fullName: d.full_name, phone: d.phone },
    tenant: { id: d.tid, name: d.tname, slug: d.slug, type: d.business_type, tagline: d.tagline, description: d.description, phone: d.tphone, address: d.address, email: d.temail },
  });
});

module.exports = router;
