import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { getDb } from '../db/init.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { v4 as uuid } from 'uuid';

const router = Router();
router.use(requireAuth);

function shipmentCode() {
  return 'SH' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 8).toUpperCase();
}

router.get('/', (req, res) => {
  try {
    const db = getDb();
    const { role, organization_id } = req.user;

    let shipments;
    if (role === 'regulatory_admin') {
      shipments = db.prepare(`
        SELECT s.*, b.batch_number, b.product_name, b.expiry_date,
               so.name as sender_name, ro.name as receiver_name
        FROM shipments s
        JOIN batches b ON s.batch_id = b.id
        JOIN organizations so ON s.sender_org_id = so.id
        JOIN organizations ro ON s.receiver_org_id = ro.id
        ORDER BY s.created_at DESC
      `).all();
    } else {
      shipments = db.prepare(`
        SELECT s.*, b.batch_number, b.product_name, b.expiry_date,
               so.name as sender_name, ro.name as receiver_name
        FROM shipments s
        JOIN batches b ON s.batch_id = b.id
        JOIN organizations so ON s.sender_org_id = so.id
        JOIN organizations ro ON s.receiver_org_id = ro.id
        WHERE s.sender_org_id = ? OR s.receiver_org_id = ?
        ORDER BY s.created_at DESC
      `).all(organization_id, organization_id);
    }

    res.json({ shipments });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to fetch shipments' });
  }
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const { role, organization_id } = req.user;
  const shipment = db.prepare(`
    SELECT s.*, b.batch_number, b.product_name, b.product_code, b.manufacture_date, b.expiry_date, b.quantity as batch_quantity,
           so.name as sender_name, so.address as sender_address,
           ro.name as receiver_name, ro.address as receiver_address
    FROM shipments s
    JOIN batches b ON s.batch_id = b.id
    JOIN organizations so ON s.sender_org_id = so.id
    JOIN organizations ro ON s.receiver_org_id = ro.id
    WHERE s.id = ?
  `).get(req.params.id);
  if (!shipment) return res.status(404).json({ error: 'Shipment not found' });
  if (role !== 'regulatory_admin' && shipment.sender_org_id !== organization_id && shipment.receiver_org_id !== organization_id) {
    return res.status(403).json({ error: 'You can only view shipments you sent or received' });
  }
  const events = db.prepare('SELECT * FROM shipment_events WHERE shipment_id = ? ORDER BY created_at ASC').all(req.params.id);
  res.json({ shipment, events });
});

router.get('/code/:code', (req, res) => {
  const db = getDb();
  const code = req.params.code.trim().toUpperCase();
  const { role, organization_id } = req.user;
  const shipment = db.prepare(`
    SELECT s.*, b.batch_number, b.product_name, b.product_code, b.manufacture_date, b.expiry_date, b.quantity as batch_quantity,
           so.name as sender_name, so.address as sender_address,
           ro.name as receiver_name, ro.address as receiver_address
    FROM shipments s
    JOIN batches b ON s.batch_id = b.id
    JOIN organizations so ON s.sender_org_id = so.id
    JOIN organizations ro ON s.receiver_org_id = ro.id
    WHERE s.shipment_code = ?
  `).get(code);
  if (!shipment) return res.status(404).json({ error: 'Shipment not found' });
  if (role !== 'regulatory_admin' && shipment.sender_org_id !== organization_id && shipment.receiver_org_id !== organization_id) {
    return res.status(403).json({ error: 'You can only view shipments you sent or received' });
  }
  const events = db.prepare('SELECT * FROM shipment_events WHERE shipment_id = ? ORDER BY created_at ASC').all(shipment.id);
  res.json({ shipment, events });
});

router.post(
  '/',
  [
    body('batchId').trim().notEmpty(),
    body('receiverOrgId').trim().notEmpty(),
    body('notes').optional().trim(),
  ],
  (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      if (req.user.role === 'retailer') return res.status(403).json({ error: 'Retailers cannot create shipments; you can only receive and verify' });
      if (req.user.role === 'regulatory_admin') return res.status(403).json({ error: 'Regulatory admin cannot create shipments' });

      const db = getDb();
      const batch = db.prepare('SELECT * FROM batches WHERE id = ?').get(req.body.batchId);
      if (!batch) return res.status(404).json({ error: 'Batch not found' });
      if (req.user.role === 'manufacturer') {
        if (batch.manufacturer_id !== req.user.organization_id) return res.status(403).json({ error: 'You can only ship batches you manufactured' });
      } else if (req.user.role === 'distributor') {
        const inv = db.prepare('SELECT * FROM inventory WHERE organization_id = ? AND batch_id = ?').get(req.user.organization_id, req.body.batchId);
        if (!inv) return res.status(403).json({ error: 'You can only ship batches in your inventory' });
      }

      const id = uuid();
      const code = shipmentCode();
      db.prepare(
        `INSERT INTO shipments (id, shipment_code, batch_id, sender_org_id, receiver_org_id, status, notes) VALUES (?, ?, ?, ?, ?, 'pending', ?)`
      ).run(id, code, req.body.batchId, req.user.organization_id, req.body.receiverOrgId, req.body.notes || null);

      const shipment = db.prepare(`
        SELECT s.*, b.batch_number, b.product_name, so.name as sender_name, ro.name as receiver_name
        FROM shipments s JOIN batches b ON s.batch_id = b.id
        JOIN organizations so ON s.sender_org_id = so.id JOIN organizations ro ON s.receiver_org_id = ro.id
        WHERE s.id = ?
      `).get(id);
      res.status(201).json({ shipment });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to create shipment' });
    }
  }
);

router.patch(
  '/:id/status',
  [
    body('status').isIn(['dispatched', 'in_transit', 'delivered', 'cancelled']),
    body('location').optional().trim(),
    body('description').optional().trim(),
  ],
  (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const db = getDb();
      const shipment = db.prepare('SELECT * FROM shipments WHERE id = ?').get(req.params.id);
      if (!shipment) return res.status(404).json({ error: 'Shipment not found' });

      const isAdmin = req.user.role === 'regulatory_admin';
      const isParty = shipment.sender_org_id === req.user.organization_id || shipment.receiver_org_id === req.user.organization_id;
      if (!isAdmin && !isParty) return res.status(403).json({ error: 'Only sender or receiver can update shipment status' });

      const { status, location, description } = req.body;
      const now = new Date().toISOString();

      if (status === 'dispatched') {
        db.prepare('UPDATE shipments SET status = ?, dispatched_at = ? WHERE id = ?').run(status, now, req.params.id);
      } else if (status === 'delivered') {
        db.prepare('UPDATE shipments SET status = ?, delivered_at = ? WHERE id = ?').run(status, now, req.params.id);
        const inv = db.prepare('SELECT * FROM inventory WHERE organization_id = ? AND batch_id = ?').get(shipment.receiver_org_id, shipment.batch_id);
        const qty = 1;
        if (inv) {
          db.prepare('UPDATE inventory SET quantity = quantity + ?, updated_at = ? WHERE id = ?').run(qty, now, inv.id);
        } else {
          db.prepare('INSERT INTO inventory (organization_id, batch_id, quantity, received_at) VALUES (?, ?, ?, ?)').run(shipment.receiver_org_id, shipment.batch_id, qty, now);
        }
        db.prepare('UPDATE batches SET status = ? WHERE id = ?').run('received', shipment.batch_id);
      } else {
        db.prepare('UPDATE shipments SET status = ? WHERE id = ?').run(status, req.params.id);
      }

      db.prepare('INSERT INTO shipment_events (shipment_id, event_type, location, description, created_by) VALUES (?, ?, ?, ?, ?)').run(req.params.id, status, location || null, description || null, req.user.id);

      const updated = db.prepare(`
        SELECT s.*, b.batch_number, b.product_name, so.name as sender_name, ro.name as receiver_name
        FROM shipments s JOIN batches b ON s.batch_id = b.id
        JOIN organizations so ON s.sender_org_id = so.id JOIN organizations ro ON s.receiver_org_id = ro.id
        WHERE s.id = ?
      `).get(req.params.id);
      res.json({ shipment: updated });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to update shipment' });
    }
  }
);

export default router;
