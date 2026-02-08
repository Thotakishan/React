import { Router } from 'express';
import { getDb } from '../db/init.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.use(requireRole('regulatory_admin'));

router.get('/dashboard', (req, res) => {
  try {
    const db = getDb();
    const batchesTotal = db.prepare('SELECT COUNT(*) as c FROM batches').get();
    const shipmentsTotal = db.prepare('SELECT COUNT(*) as c FROM shipments').get();
    const shipmentsByStatus = db.prepare(
      'SELECT status, COUNT(*) as count FROM shipments GROUP BY status'
    ).all();
    const batchesByStatus = db.prepare(
      'SELECT status, COUNT(*) as count FROM batches GROUP BY status'
    ).all();
    const recentShipments = db.prepare(`
      SELECT s.*, b.batch_number, b.product_name, so.name as sender_name, ro.name as receiver_name
      FROM shipments s
      JOIN batches b ON s.batch_id = b.id
      JOIN organizations so ON s.sender_org_id = so.id
      JOIN organizations ro ON s.receiver_org_id = ro.id
      ORDER BY s.created_at DESC LIMIT 10
    `).all();
    const expiringBatches = db.prepare(`
      SELECT b.*, o.name as manufacturer_name
      FROM batches b
      JOIN organizations o ON b.manufacturer_id = o.id
      WHERE b.expiry_date BETWEEN date('now') AND date('now', '+90 days')
      ORDER BY b.expiry_date ASC LIMIT 20
    `).all();

    res.json({
      summary: {
        totalBatches: batchesTotal.c,
        totalShipments: shipmentsTotal.c,
        shipmentsByStatus: shipmentsByStatus.reduce((a, x) => ({ ...a, [x.status]: x.count }), {}),
        batchesByStatus: batchesByStatus.reduce((a, x) => ({ ...a, [x.status]: x.count }), {}),
      },
      recentShipments,
      expiringBatches,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

router.get('/traceability', (req, res) => {
  try {
    const db = getDb();
    const { batchId } = req.query;
    if (!batchId) {
      return res.status(400).json({ error: 'batchId required' });
    }
    const batch = db.prepare(`
      SELECT b.*, o.name as manufacturer_name, o.license_number, o.address as manufacturer_address
      FROM batches b JOIN organizations o ON b.manufacturer_id = o.id WHERE b.id = ?
    `).get(batchId);
    if (!batch) return res.status(404).json({ error: 'Batch not found' });

    const shipments = db.prepare(`
      SELECT s.*, so.name as sender_name, ro.name as receiver_name,
             se.event_type, se.location, se.description, se.created_at as event_at
      FROM shipments s
      JOIN organizations so ON s.sender_org_id = so.id
      JOIN organizations ro ON s.receiver_org_id = ro.id
      LEFT JOIN shipment_events se ON se.shipment_id = s.id
      WHERE s.batch_id = ?
      ORDER BY s.created_at, se.created_at
    `).all(batchId);

    res.json({ batch, chain: shipments });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to generate traceability report' });
  }
});

router.get('/compliance', (req, res) => {
  try {
    const db = getDb();
    const orgs = db.prepare(`
      SELECT o.*, 
        (SELECT COUNT(*) FROM batches b WHERE b.manufacturer_id = o.id) as batches_created,
        (SELECT COUNT(*) FROM shipments s WHERE s.sender_org_id = o.id OR s.receiver_org_id = o.id) as shipments_count
      FROM organizations o
      ORDER BY o.type, o.name
    `).all();
    const batchesWithoutLicense = db.prepare(`
      SELECT b.*, o.name as manufacturer_name, o.license_number
      FROM batches b JOIN organizations o ON b.manufacturer_id = o.id
      WHERE o.license_number IS NULL OR o.license_number = ''
    `).all();
    const expiredBatches = db.prepare(`
      SELECT b.*, o.name as manufacturer_name FROM batches b
      JOIN organizations o ON b.manufacturer_id = o.id
      WHERE date(b.expiry_date) < date('now')
    `).all();

    res.json({
      organizations: orgs,
      complianceIssues: {
        manufacturersWithoutLicense: batchesWithoutLicense.length,
        expiredBatchesInSystem: expiredBatches.length,
      },
      expiredBatches,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to generate compliance report' });
  }
});

export default router;
