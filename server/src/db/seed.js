import bcrypt from 'bcryptjs';
import { getDb, initDb } from './init.js';
import { v4 as uuid } from 'uuid';

const ORG_MFG = '11111111-1111-1111-1111-111111111111';
const ORG_DIST = '22222222-2222-2222-2222-222222222222';
const ORG_RET = '33333333-3333-3333-3333-333333333333';
const ORG_HOSP = '44444444-4444-4444-4444-444444444444';

async function seed() {
  initDb();
  const db = getDb();

  db.prepare(
    `INSERT OR IGNORE INTO organizations (id, name, type, license_number, address, country) VALUES 
     (?, 'PharmaCorp Inc', 'manufacturer', 'FDA-MFG-001', '100 Industrial Blvd', 'USA'),
     (?, 'MedSupply Distributors', 'distributor', 'DIST-002', '200 Logistics Way', 'USA'),
     (?, 'CarePlus Pharmacy', 'retailer', 'PHARM-003', '300 Main Street', 'USA'),
     (?, 'City General Hospital', 'hospital', 'HOSP-004', '400 Health Campus', 'USA')`
  ).run(ORG_MFG, ORG_DIST, ORG_RET, ORG_HOSP);

  const passwordHash = await bcrypt.hash('password123', 10);
  db.prepare(
    `INSERT OR IGNORE INTO users (id, email, password_hash, full_name, role, organization_id) VALUES 
     ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'admin@fda.gov', ?, 'Regulatory Admin', 'regulatory_admin', NULL),
     ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'manufacturer@pharmacorp.com', ?, 'John Manufacturer', 'manufacturer', ?),
     ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'distributor@medsupply.com', ?, 'Jane Distributor', 'distributor', ?),
     ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'retailer@careplus.com', ?, 'Bob Retailer', 'retailer', ?)`
  ).run(passwordHash, passwordHash, ORG_MFG, passwordHash, ORG_DIST, passwordHash, ORG_RET);

  const batchId = uuid();
  const existingBatch = db.prepare("SELECT id FROM batches WHERE batch_number = 'BATCH-2024-001'").get();
  if (!existingBatch) {
    db.prepare(
      `INSERT INTO batches (id, batch_number, product_name, product_code, manufacturer_id, quantity, unit, manufacture_date, expiry_date, status) VALUES 
       (?, 'BATCH-2024-001', 'Aspirin 100mg', 'ASP-100', ?, 10000, 'tablets', '2024-01-15', '2026-01-15', 'created')`
    ).run(batchId, ORG_MFG);

    const shipmentId = uuid();
    const code = 'SHDEMO' + Date.now().toString(36).toUpperCase().slice(-6);
    db.prepare(
      `INSERT INTO shipments (id, shipment_code, batch_id, sender_org_id, receiver_org_id, status) VALUES 
       (?, ?, ?, ?, ?, 'in_transit')`
    ).run(shipmentId, code, batchId, ORG_MFG, ORG_DIST);

    db.prepare(
      `INSERT INTO shipment_events (shipment_id, event_type, location, description) VALUES 
       (?, 'pending', NULL, 'Shipment created'),
       (?, 'dispatched', 'PharmaCorp Warehouse', 'Dispatched to distributor'),
       (?, 'in_transit', 'In transit', 'En route to MedSupply')`
    ).run(shipmentId, shipmentId, shipmentId);
  }

  console.log('Seed complete. Demo users (password: password123):');
  console.log('  admin@fda.gov (Regulatory Admin)');
  console.log('  manufacturer@pharmacorp.com (Manufacturer)');
  console.log('  distributor@medsupply.com (Distributor)');
  console.log('  retailer@careplus.com (Retailer)');
  db.close();
}

seed().catch(console.error);
