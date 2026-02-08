import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { getDb, initDb } from './db/init.js';
import authRoutes from './routes/auth.js';
import batchesRoutes from './routes/batches.js';
import shipmentsRoutes from './routes/shipments.js';
import reportsRoutes from './routes/reports.js';
import inventoryRoutes from './routes/inventory.js';
import organizationsRoutes from './routes/organizations.js';

const PORT = process.env.PORT || 4000;
const app = express();

// Ensure demo users exist so login works out of the box
async function ensureDemoUsers() {
  let db = getDb();
  try {
    const count = db.prepare('SELECT COUNT(*) as c FROM users').get();
    if (count.c > 0) return;
  } catch (e) {
    if (e.message && e.message.includes('no such table')) {
      initDb();
      db = getDb();
    } else throw e;
  }
  const ORG_MFG = '11111111-1111-1111-1111-111111111111';
  const ORG_DIST = '22222222-2222-2222-2222-222222222222';
  const ORG_RET = '33333333-3333-3333-3333-333333333333';
  const ORG_HOSP = '44444444-4444-4444-4444-444444444444';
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
  console.log('Demo users created. Login with admin@fda.gov / password123');
}

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/batches', batchesRoutes);
app.use('/api/shipments', shipmentsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/organizations', organizationsRoutes);

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

ensureDemoUsers()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to ensure demo users:', err);
    process.exit(1);
  });
