const router = require('express').Router();
const pool = require('../db/pool');
const { auth, requireRole } = require('../middleware/auth');

// GET /api/staff
router.get('/', auth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT s.id, s.full_name, s.email, s.is_active,
            COALESCE(array_agg(ss.service_id) FILTER (WHERE ss.service_id IS NOT NULL), '{}') AS service_ids
     FROM staff s
     LEFT JOIN staff_services ss ON ss.staff_id = s.id
     WHERE s.tenant_id = $1 AND s.is_active = true
     GROUP BY s.id ORDER BY s.full_name`,
    [req.user.tenantId]
  );
  res.json(rows);
});

// POST /api/staff
router.post('/', auth, requireRole('admin'), async (req, res) => {
  const { fullName, email, serviceIds = [] } = req.body;
  if (!fullName) return res.status(400).json({ error: 'fullName required' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO staff (tenant_id, full_name, email) VALUES ($1,$2,$3) RETURNING *`,
      [req.user.tenantId, fullName, email]
    );
    const staffId = rows[0].id;
    for (const svcId of serviceIds) {
      await client.query(
        `INSERT INTO staff_services (staff_id, service_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
        [staffId, svcId]
      );
    }
    await client.query('COMMIT');
    res.status(201).json({ ...rows[0], service_ids: serviceIds });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

// PUT /api/staff/:id
router.put('/:id', auth, requireRole('admin'), async (req, res) => {
  const { fullName, email, serviceIds } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE staff SET full_name=$1, email=$2 WHERE id=$3 AND tenant_id=$4 RETURNING *`,
      [fullName, email, req.params.id, req.user.tenantId]
    );
    if (!rows[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Not found' }); }

    if (serviceIds !== undefined) {
      await client.query(`DELETE FROM staff_services WHERE staff_id=$1`, [req.params.id]);
      for (const svcId of serviceIds) {
        await client.query(
          `INSERT INTO staff_services (staff_id, service_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
          [req.params.id, svcId]
        );
      }
    }
    await client.query('COMMIT');
    res.json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

// DELETE /api/staff/:id (soft delete)
router.delete('/:id', auth, requireRole('admin'), async (req, res) => {
  await pool.query(
    `UPDATE staff SET is_active=false WHERE id=$1 AND tenant_id=$2`,
    [req.params.id, req.user.tenantId]
  );
  res.json({ success: true });
});

module.exports = router;
