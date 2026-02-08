import { Router } from 'express';
import { body, query, validationResult } from 'express-validator';
import { getDb } from '../db/init.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { v4 as uuid } from 'uuid';

const router = Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  try {
    const db = getDb();
    const { role, organization_id } = req.user;
    let batches;

    if (role === 'regulatory_admin') {
      batches = db.prepare(`
        SELECT b.*, o.name as manufacturer_name
        FROM batches b
        JOIN organizations o ON b.manufacturer_id = o.id
        ORDER BY b.created_at DESC
      `).all();
    } else if (role === 'manufacturer') {
      batches = db.prepare('SELECT * FROM batches WHERE manufacturer_id = ? ORDER BY created_at DESC').all(organization_id);
    } else {
      const inv = db.prepare(`
        SELECT i.*, b.batch_number, b.product_name, b.product_code, b.manufacture_date, b.expiry_date, b.status as batch_status
        FROM inventory i
        JOIN batches b ON i.batch_id = b.id
        WHERE i.organization_id = ?
      `).all(organization_id);
      const batchIds = [...new Set(inv.map((i) => i.batch_id))];
      batches = batchIds.length
        ? db.prepare(`SELECT b.*, o.name as manufacturer_name FROM batches b JOIN organizations o ON b.manufacturer_id = o.id WHERE b.id IN (${batchIds.map(() => '?').join(',')}) ORDER BY b.created_at DESC`).all(...batchIds)
        : [];
    }

    res.json({ batches });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to fetch batches' });
  }
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const { role, organization_id } = req.user;
  const batch = db.prepare(`
    SELECT b.*, o.name as manufacturer_name, o.license_number as manufacturer_license
    FROM batches b
    JOIN organizations o ON b.manufacturer_id = o.id
    WHERE b.id = ?
  `).get(req.params.id);
  if (!batch) return res.status(404).json({ error: 'Batch not found' });
  if (role !== 'regulatory_admin') {
    if (role === 'manufacturer') {
      if (batch.manufacturer_id !== organization_id) return res.status(403).json({ error: 'You can only view batches you manufactured' });
    } else {
      const hasAccess = db.prepare('SELECT 1 FROM inventory WHERE organization_id = ? AND batch_id = ?').get(organization_id, batch.id);
      if (!hasAccess) return res.status(403).json({ error: 'You can only view batches in your inventory' });
    }
  }
  const shipments = db.prepare(`
    SELECT s.*, so.name as sender_name, ro.name as receiver_name
    FROM shipments s
    JOIN organizations so ON s.sender_org_id = so.id
    JOIN organizations ro ON s.receiver_org_id = ro.id
    WHERE s.batch_id = ?
    ORDER BY s.created_at DESC
  `).all(req.params.id);
  res.json({ batch, shipments });
});

router.get('/by-code/:code', (req, res) => {
  const db = getDb();
  const code = req.params.code.trim();
  const { role, organization_id } = req.user;
  const batch = db.prepare(`
    SELECT b.*, o.name as manufacturer_name, o.license_number as manufacturer_license
    FROM batches b
    JOIN organizations o ON b.manufacturer_id = o.id
    WHERE b.batch_number = ? OR b.id = ?
  `).get(code, code);
  if (!batch) return res.status(404).json({ error: 'Batch not found' });
  if (role !== 'regulatory_admin') {
    if (role === 'manufacturer') {
      if (batch.manufacturer_id !== organization_id) return res.status(403).json({ error: 'You can only view batches you manufactured' });
    } else {
      const hasAccess = db.prepare('SELECT 1 FROM inventory WHERE organization_id = ? AND batch_id = ?').get(organization_id, batch.id);
      if (!hasAccess) return res.status(403).json({ error: 'You can only view batches in your inventory' });
    }
  }
  const shipments = db.prepare(`
    SELECT s.*, so.name as sender_name, ro.name as receiver_name
    FROM shipments s
    JOIN organizations so ON s.sender_org_id = so.id
    JOIN organizations ro ON s.receiver_org_id = ro.id
    WHERE s.batch_id = ?
    ORDER BY s.created_at DESC
  `).all(batch.id);
  res.json({ batch, shipments });
});

router.post(
  '/',
  requireRole('manufacturer'),
  [
    body('batchNumber').trim().notEmpty(),
    body('productName').trim().notEmpty(),
    body('productCode').optional().trim(),
    body('quantity').isInt({ min: 1 }),
    body('unit').optional().trim(),
    body('manufactureDate').isISO8601(),
    body('expiryDate').isISO8601(),
    body('metadata').optional(),
  ],
  (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const db = getDb();
      const existing = db.prepare('SELECT id FROM batches WHERE batch_number = ?').get(req.body.batchNumber);
      if (existing) return res.status(400).json({ error: 'Batch number already exists' });

      const id = uuid();
      const {
        batchNumber,
        productName,
        productCode,
        quantity,
        unit,
        manufactureDate,
        expiryDate,
        metadata,
      } = req.body;

      db.prepare(
        `INSERT INTO batches (id, batch_number, product_name, product_code, manufacturer_id, quantity, unit, manufacture_date, expiry_date, metadata)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        batchNumber,
        productName,
        productCode || null,
        req.user.organization_id,
        quantity,
        unit || 'units',
        manufactureDate,
        expiryDate,
        metadata ? JSON.stringify(metadata) : null
      );

      const batch = db.prepare('SELECT * FROM batches WHERE id = ?').get(id);
      res.status(201).json({ batch });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to create batch' });
    }
  }
);

export default router;
