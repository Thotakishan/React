-- Drug Supply Chain DB Schema
CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('manufacturer', 'distributor', 'retailer', 'hospital')),
  license_number TEXT,
  address TEXT,
  country TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('manufacturer', 'distributor', 'retailer', 'regulatory_admin')),
  organization_id TEXT REFERENCES organizations(id),
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS batches (
  id TEXT PRIMARY KEY,
  batch_number TEXT UNIQUE NOT NULL,
  product_name TEXT NOT NULL,
  product_code TEXT,
  manufacturer_id TEXT NOT NULL REFERENCES organizations(id),
  quantity INTEGER NOT NULL,
  unit TEXT DEFAULT 'units',
  manufacture_date TEXT NOT NULL,
  expiry_date TEXT NOT NULL,
  status TEXT DEFAULT 'created' CHECK(status IN ('created', 'dispatched', 'in_transit', 'received', 'recalled')),
  created_at TEXT DEFAULT (datetime('now')),
  metadata TEXT
);

CREATE TABLE IF NOT EXISTS shipments (
  id TEXT PRIMARY KEY,
  shipment_code TEXT UNIQUE NOT NULL,
  batch_id TEXT NOT NULL REFERENCES batches(id),
  sender_org_id TEXT NOT NULL REFERENCES organizations(id),
  receiver_org_id TEXT NOT NULL REFERENCES organizations(id),
  status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'dispatched', 'in_transit', 'delivered', 'cancelled')),
  dispatched_at TEXT,
  delivered_at TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  notes TEXT
);

CREATE TABLE IF NOT EXISTS shipment_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shipment_id TEXT NOT NULL REFERENCES shipments(id),
  event_type TEXT NOT NULL,
  location TEXT,
  description TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  created_by TEXT REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  batch_id TEXT NOT NULL REFERENCES batches(id),
  quantity INTEGER NOT NULL,
  received_at TEXT,
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(organization_id, batch_id)
);

CREATE INDEX idx_batches_manufacturer ON batches(manufacturer_id);
CREATE INDEX idx_batches_status ON batches(status);
CREATE INDEX idx_shipments_batch ON shipments(batch_id);
CREATE INDEX idx_shipments_status ON shipments(status);
CREATE INDEX idx_shipment_events_shipment ON shipment_events(shipment_id);
CREATE INDEX idx_inventory_org ON inventory(organization_id);
