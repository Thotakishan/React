import { Router } from 'express';
import { getDb } from '../db/init.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  try {
    const db = getDb();
    const { organization_id, role } = req.user;
    if (role === 'regulatory_admin') {
      const inventory = db.prepare(`
        SELECT i.*, b.batch_number, b.product_name, b.product_code, b.manufacture_date, b.expiry_date, b.status as batch_status,
               o.name as organization_name
        FROM inventory i
        JOIN batches b ON i.batch_id = b.id
        JOIN organizations o ON i.organization_id = o.id
        ORDER BY b.expiry_date ASC
      `).all();
      return res.json({ inventory });
    }
    const inventory = db.prepare(`
      SELECT i.*, b.batch_number, b.product_name, b.product_code, b.manufacture_date, b.expiry_date, b.status as batch_status
      FROM inventory i
      JOIN batches b ON i.batch_id = b.id
      WHERE i.organization_id = ?
      ORDER BY b.expiry_date ASC
    `).all(organization_id);
    res.json({ inventory });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to fetch inventory' });
  }
});

export default router;
