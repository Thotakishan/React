import { Router } from 'express';
import { getDb } from '../db/init.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  try {
    const db = getDb();
    const { role, organization_id } = req.user;
    let orgs;
    if (role === 'regulatory_admin') {
      orgs = db.prepare('SELECT id, name, type, license_number, address, country FROM organizations ORDER BY type, name').all();
    } else {
      orgs = db.prepare('SELECT id, name, type, license_number, address, country FROM organizations WHERE id != ? ORDER BY type, name').all(organization_id);
    }
    res.json({ organizations: orgs });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to fetch organizations' });
  }
});

export default router;
