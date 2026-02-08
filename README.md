# Drug Supply Chain — Traceability Platform

A full-stack platform to manage and track the movement of drugs from **manufacturers** to **distributors**, **retailers**, and **hospitals**, with **regulatory admin** oversight.

## Tech Stack

- **Backend:** Node.js, Express, SQLite (better-sqlite3), JWT auth
- **Frontend:** React 18, Vite, React Router, Tailwind CSS
- **Features:** QR/Barcode-ready (shipment & batch codes), batch validation, expiry tracking, shipment updates, compliance reporting (FDA/WHO-style)

## User Roles

| Role | Capabilities |
|------|--------------|
| **Manufacturer** | Register product batches, dispatch shipments |
| **Distributor** | Manage incoming/outgoing shipments, update status |
| **Retailer / Hospital** | Receive shipments, verify product authenticity, view inventory |
| **Regulatory Admin** | Monitor compliance, generate traceability & compliance reports |

## Main Pages

- **Supply Chain Dashboard** — Real-time batch and shipment movement
- **Shipment Tracking** — Look up by code or scan QR/barcode
- **Inventory & Batch Management** — Batch validation, expiry tracking, create batches (manufacturer)
- **Admin Reports** — Compliance overview, traceability, expiring batches

## Quick Start

### 1. Backend

```bash
cd server
npm install
cp .env.example .env
npm run db:init
npm run db:seed
npm run dev
```

Server runs at **http://localhost:4000**.

### 2. Frontend

```bash
cd client
npm install
npm run dev
```

App runs at **http://localhost:3000** (proxies `/api` to the backend).

### 3. Demo Logins (password: `password123`)

- **Regulatory Admin:** `admin@fda.gov`
- **Manufacturer:** `manufacturer@pharmacorp.com`
- **Distributor:** `distributor@medsupply.com`
- **Retailer:** `retailer@careplus.com`

## API Overview

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register (body: email, password, fullName, role, organization?) |
| POST | `/api/auth/login` | Login (body: email, password) |
| GET | `/api/auth/me` | Current user + organization (Bearer token) |
| GET | `/api/batches` | List batches (role-scoped) |
| GET | `/api/batches/:id` | Batch detail + shipments |
| GET | `/api/batches/by-code/:code` | Lookup by batch number (for QR) |
| POST | `/api/batches` | Create batch (manufacturer only) |
| GET | `/api/shipments` | List shipments (role-scoped) |
| GET | `/api/shipments/:id` | Shipment detail + events |
| GET | `/api/shipments/code/:code` | Lookup by shipment code (for QR) |
| POST | `/api/shipments` | Create shipment (batchId, receiverOrgId, notes?) |
| PATCH | `/api/shipments/:id/status` | Update status (status, location?, description?) |
| GET | `/api/inventory` | List inventory (role-scoped) |
| GET | `/api/organizations` | List organizations (for dropdowns) |
| GET | `/api/reports/dashboard` | Admin dashboard stats |
| GET | `/api/reports/traceability?batchId=` | End-to-end traceability for a batch |
| GET | `/api/reports/compliance` | Compliance overview (orgs, expired batches) |

## Environment

- **server/.env:** `PORT`, `JWT_SECRET`, `NODE_ENV`
- Database file: `server/data/supplychain.db` (created on first run)

## License

MIT
