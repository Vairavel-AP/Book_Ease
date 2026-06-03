const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');

const sign = (user, tenantId) =>
  jwt.sign({ userId: user.id, tenantId, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { tenantSlug, email, password, fullName, phone, role = 'customer' } = req.body;
  if (!tenantSlug || !email || !password || !fullName)
    return res.status(400).json({ error: 'tenantSlug, email, password, and fullName are required' });
  if (!['admin', 'customer'].includes(role))
    return res.status(400).json({ error: 'Role must be admin or customer' });

  try {
    const tRes = await pool.query(`SELECT id FROM tenants WHERE slug=$1`, [tenantSlug]);
    if (!tRes.rows[0]) return res.status(404).json({ error: 'Business not found' });
    const tenantId = tRes.rows[0].id;

    const hash = await bcrypt.hash(password, 10);
    const uRes = await pool.query(
      `INSERT INTO users (tenant_id,email,password_hash,full_name,phone,role)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id,email,role,full_name,phone`,
      [tenantId, email, hash, fullName, phone, role]
    );
    const user = uRes.rows[0];
    res.status(201).json({ token: sign(user, tenantId), user });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email already registered for this business' });
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { tenantSlug, email, password } = req.body;
  if (!tenantSlug || !email || !password)
    return res.status(400).json({ error: 'All fields required' });

  try {
    const result = await pool.query(
      `SELECT u.*,t.id AS tid,t.name AS tenant_name,t.slug,t.business_type
       FROM users u JOIN tenants t ON t.id=u.tenant_id
       WHERE u.email=$1 AND t.slug=$2`,
      [email, tenantSlug]
    );
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash)))
      return res.status(401).json({ error: 'Invalid credentials' });

    res.json({
      token: sign(user, user.tid),
      user: { id: user.id, email: user.email, role: user.role, fullName: user.full_name, phone: user.phone },
      tenant: { id: user.tid, name: user.tenant_name, slug: user.slug, type: user.business_type },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
  const r = await pool.query(
    `SELECT u.id,u.email,u.role,u.full_name,u.phone,
            t.id AS tenant_id,t.name AS tenant_name,t.slug,t.business_type,t.description,t.phone AS tenant_phone,t.address
     FROM users u JOIN tenants t ON t.id=u.tenant_id WHERE u.id=$1`,
    [req.user.userId]
  );
  if (!r.rows[0]) return res.status(404).json({ error: 'User not found' });
  const row = r.rows[0];
  res.json({
    user: { id: row.id, email: row.email, role: row.role, fullName: row.full_name, phone: row.phone },
    tenant: { id: row.tenant_id, name: row.tenant_name, slug: row.slug, type: row.business_type, description: row.description },
  });
});

// GET /api/auth/tenants — list all tenants for slug lookup
router.get('/tenants', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT name,slug,business_type,description FROM tenants ORDER BY name`
  );
  res.json(rows);
});

module.exports = router;
