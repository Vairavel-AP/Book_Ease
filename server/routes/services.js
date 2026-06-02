const router = require('express').Router();
const pool = require('../db/pool');
const { auth, requireRole } = require('../middleware/auth');

// GET /api/services
router.get('/', auth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT * FROM services WHERE tenant_id = $1 AND is_active = true ORDER BY name`,
    [req.user.tenantId]
  );
  res.json(rows);
});

// POST /api/services
router.post('/', auth, requireRole('admin'), async (req, res) => {
  const { name, durationMins, price } = req.body;
  if (!name || !durationMins) return res.status(400).json({ error: 'name and durationMins required' });
  const { rows } = await pool.query(
    `INSERT INTO services (tenant_id, name, duration_mins, price)
     VALUES ($1,$2,$3,$4) RETURNING *`,
    [req.user.tenantId, name, durationMins, price || 0]
  );
  res.status(201).json(rows[0]);
});

// PUT /api/services/:id
router.put('/:id', auth, requireRole('admin'), async (req, res) => {
  const { name, durationMins, price, isActive } = req.body;
  const { rows } = await pool.query(
    `UPDATE services SET name=$1, duration_mins=$2, price=$3, is_active=$4
     WHERE id=$5 AND tenant_id=$6 RETURNING *`,
    [name, durationMins, price, isActive, req.params.id, req.user.tenantId]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Service not found' });
  res.json(rows[0]);
});

// DELETE /api/services/:id  (soft delete)
router.delete('/:id', auth, requireRole('admin'), async (req, res) => {
  await pool.query(
    `UPDATE services SET is_active=false WHERE id=$1 AND tenant_id=$2`,
    [req.params.id, req.user.tenantId]
  );
  res.json({ success: true });
});

module.exports = router;
