const router = require('express').Router();
const pool = require('../db/pool');
const { auth, requireRole } = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT * FROM services WHERE tenant_id=$1 AND is_active=true ORDER BY category,name`,
    [req.user.tenantId]
  );
  res.json(rows);
});

router.post('/', auth, requireRole('admin'), async (req, res) => {
  const { name, description, durationMins, price, category } = req.body;
  if (!name || !durationMins) return res.status(400).json({ error: 'name and durationMins required' });
  const { rows } = await pool.query(
    `INSERT INTO services (tenant_id,name,description,duration_mins,price,category)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [req.user.tenantId, name, description, durationMins, price || 0, category]
  );
  res.status(201).json(rows[0]);
});

router.put('/:id', auth, requireRole('admin'), async (req, res) => {
  const { name, description, durationMins, price, category, isActive } = req.body;
  const { rows } = await pool.query(
    `UPDATE services SET name=$1,description=$2,duration_mins=$3,price=$4,category=$5,is_active=$6
     WHERE id=$7 AND tenant_id=$8 RETURNING *`,
    [name, description, durationMins, price, category, isActive, req.params.id, req.user.tenantId]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
});

router.delete('/:id', auth, requireRole('admin'), async (req, res) => {
  await pool.query(`UPDATE services SET is_active=false WHERE id=$1 AND tenant_id=$2`,
    [req.params.id, req.user.tenantId]);
  res.json({ success: true });
});

module.exports = router;
