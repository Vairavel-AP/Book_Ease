const router = require('express').Router();
const pool = require('../db/pool');
const { auth, requireRole } = require('../middleware/auth');

// GET /api/availability/:staffId
router.get('/:staffId', auth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT a.* FROM availability a
     JOIN staff s ON s.id = a.staff_id
     WHERE a.staff_id = $1 AND s.tenant_id = $2
     ORDER BY a.day_of_week, a.start_time`,
    [req.params.staffId, req.user.tenantId]
  );
  res.json(rows);
});

// POST /api/availability/:staffId  — replaces entire schedule
router.post('/:staffId', auth, requireRole('admin'), async (req, res) => {
  const { slots } = req.body; // [{ dayOfWeek, startTime, endTime }]
  if (!Array.isArray(slots)) return res.status(400).json({ error: 'slots must be an array' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`DELETE FROM availability WHERE staff_id = $1`, [req.params.staffId]);
    for (const slot of slots) {
      await client.query(
        `INSERT INTO availability (staff_id, day_of_week, start_time, end_time)
         VALUES ($1,$2,$3,$4)`,
        [req.params.staffId, slot.dayOfWeek, slot.startTime, slot.endTime]
      );
    }
    await client.query('COMMIT');
    res.json({ success: true });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

module.exports = router;
