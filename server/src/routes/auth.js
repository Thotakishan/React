import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { body, validationResult } from 'express-validator';
import { getDb } from '../db/init.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { v4 as uuid } from 'uuid';

const router = Router();

router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('fullName').trim().notEmpty(),
    body('role').isIn(['manufacturer', 'distributor', 'retailer', 'regulatory_admin']),
    body('organizationId').optional().isString(),
    body('organization').optional().isObject(), // { name, type, licenseNumber, address, country }
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { email, password, fullName, role, organizationId, organization } = req.body;
      const db = getDb();

      if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      let orgId = organizationId;
      if (!orgId && organization && role !== 'regulatory_admin') {
        orgId = uuid();
        db.prepare(
          `INSERT INTO organizations (id, name, type, license_number, address, country) VALUES (?, ?, ?, ?, ?, ?)`
        ).run(
          orgId,
          organization.name || 'Unnamed',
          organization.type || role,
          organization.licenseNumber || null,
          organization.address || null,
          organization.country || null
        );
      }

      const id = uuid();
      const passwordHash = await bcrypt.hash(password, 10);
      db.prepare(
        `INSERT INTO users (id, email, password_hash, full_name, role, organization_id) VALUES (?, ?, ?, ?, ?, ?)`
      ).run(id, email, passwordHash, fullName, role, orgId || null);

      const user = db.prepare('SELECT id, email, full_name, role, organization_id FROM users WHERE id = ?').get(id);
      const token = signToken(user.id);
      res.status(201).json({ user, token });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Registration failed' });
    }
  }
);

router.post(
  '/login',
  [body('email').isEmail().normalizeEmail(), body('password').exists()],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { email, password } = req.body;
      const db = getDb();
      const user = db.prepare(
        'SELECT id, email, password_hash, full_name, role, organization_id FROM users WHERE email = ?'
      ).get(email);

      if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      delete user.password_hash;
      const token = signToken(user.id);
      res.json({ user, token });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Login failed' });
    }
  }
);

router.get('/me', requireAuth, (req, res) => {
  const db = getDb();
  const org = req.user.organization_id
    ? db.prepare('SELECT * FROM organizations WHERE id = ?').get(req.user.organization_id)
    : null;
  res.json({ user: req.user, organization: org });
});

export default router;
