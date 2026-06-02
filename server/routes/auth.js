const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { tenantSlug, email, password, fullName, role = 'customer' } = req.body;
  if (!tenantSlug || !email || !password)
    return res.status(400).json({ error: 'tenantSlug, email and password are required' });

  try {
    const tenantRes = await pool.query(`SELECT id FROM tenants WHERE slug = $1`, [tenantSlug]);
    if (!tenantRes.rows[0]) return res.status(404).json({ error: 'Tenant not found' });
    const tenantId = tenantRes.rows[0].id;

    const hash = await bcrypt.hash(password, 10);
    const userRes = await pool.query(
      `INSERT INTO users (tenant_id, email, password_hash, full_name, role)
       VALUES ($1,$2,$3,$4,$5) RETURNING id, email, role, full_name`,
      [tenantId, email, hash, fullName, role]
    );
    const user = userRes.rows[0];
    const token = jwt.sign(
      { userId: user.id, tenantId, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.status(201).json({ token, user });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email already registered' });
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
      `SELECT u.*, t.id AS tid FROM users u
       JOIN tenants t ON t.id = u.tenant_id
       WHERE u.email = $1 AND t.slug = $2`,
      [email, tenantSlug]
    );
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash)))
      return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { userId: user.id, tenantId: user.tid, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({
      token,
      user: { id: user.id, email: user.email, role: user.role, fullName: user.full_name },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/auth/me
router.get('/me', require('../middleware/auth').auth, async (req, res) => {
  const result = await pool.query(
    `SELECT id, email, role, full_name FROM users WHERE id = $1`, [req.user.userId]
  );
  res.json(result.rows[0]);
});

module.exports = router;
