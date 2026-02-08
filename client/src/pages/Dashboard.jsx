import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../context/AuthContext';

const statusBadgeClass = {
  pending: 'badge badge-pending',
  dispatched: 'badge badge-dispatched',
  in_transit: 'badge badge-in_transit',
  delivered: 'badge badge-delivered',
  cancelled: 'badge badge-cancelled',
  created: 'badge badge-created',
  received: 'badge badge-received',
  recalled: 'badge badge-recalled',
};

const roleLabels = {
  manufacturer: 'Register batches & dispatch',
  distributor: 'Manage shipments in/out',
  retailer: 'Receive & verify products',
  regulatory_admin: 'Monitor compliance & reports',
};

export default function Dashboard() {
  const { user } = useAuth();
  const [shipments, setShipments] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api('/shipments').then((r) => r.json()), api('/batches').then((r) => r.json())])
      .then(([s, b]) => {
        setShipments(s.shipments || []);
        setBatches(b.batches || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading text-muted">Loading dashboard...</div>;

  const recentShipments = shipments.slice(0, 8);
  const myBatches = batches.slice(0, 6);
  const inTransit = shipments.filter((s) => s.status === 'in_transit').length;
  const delivered = shipments.filter((s) => s.status === 'delivered').length;
  const expiringSoon = batches.filter((b) => {
    if (!b.expiry_date) return false;
    const exp = new Date(b.expiry_date);
    const in90 = new Date();
    in90.setDate(in90.getDate() + 90);
    return exp <= in90 && exp >= new Date();
  }).length;

  return (
    <div className="space-y-8">
      <div className="card card-lg card-padding-lg">
        <h1 className="page-title">Supply Chain Dashboard</h1>
        <p className="page-subtitle text-muted">Real-time batch and shipment movement</p>
        <div className="flex flex-wrap flex-items-center gap-3 mt-4">
          <span className="role-badge">{user?.role?.replace('_', ' ')}</span>
          <span className="text-muted-sm">{roleLabels[user?.role] || 'View traceability'}</span>
        </div>
      </div>

      <div className="card flow-strip">
        <span className="text-muted" style={{ fontWeight: 500 }}>Manufacturer</span>
        <span className="text-accent">→</span>
        <span className="text-muted" style={{ fontWeight: 500 }}>Distributor</span>
        <span className="text-accent">→</span>
        <span className="text-muted" style={{ fontWeight: 500 }}>Retailer / Hospital</span>
        <span className="text-accent">→</span>
        <span className="theme-text-muted">Patient</span>
      </div>

      <div className="grid-4">
        <div className="card card-padding">
          <p className="text-muted-sm">Total Batches</p>
          <p className="stat-value">{batches.length}</p>
        </div>
        <div className="card card-padding">
          <p className="text-muted-sm">Total Shipments</p>
          <p className="stat-value">{shipments.length}</p>
        </div>
        <div className="card card-padding">
          <p className="text-muted-sm">In Transit</p>
          <p className="stat-value accent" style={{ color: 'var(--accent)' }}>{inTransit}</p>
        </div>
        <div className="card card-padding">
          <p className="text-muted-sm">Delivered</p>
          <p className="stat-value accent" style={{ color: 'var(--accent)' }}>{delivered}</p>
        </div>
      </div>

      {expiringSoon > 0 && (
        <div className="alert-amber">
          <span style={{ fontWeight: 500 }}>{expiringSoon} batch(es) expiring within 90 days.</span>
          <Link to="/inventory" className="link-accent ml-auto">View inventory</Link>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Link to="/track" className="btn btn-primary">Track shipment</Link>
        <Link to="/inventory" className="btn btn-secondary">View inventory</Link>
        {user?.role === 'manufacturer' && (
          <Link to="/inventory" className="btn btn-secondary">Register new batch</Link>
        )}
      </div>

      <div className="grid-2-lg">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Shipments</h2>
            <Link to="/track" className="link-accent text-muted-sm">View all</Link>
          </div>
          <div className="list-divide">
            {recentShipments.length === 0 ? (
              <p className="card-padding text-muted-sm">No shipments yet.</p>
            ) : (
              recentShipments.map((s) => (
                <Link key={s.id} to={`/shipments/${s.id}`} className="list-item link-accent" style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div>
                    <p className="text-muted-sm" style={{ fontFamily: 'monospace', color: 'var(--text)' }}>{s.shipment_code}</p>
                    <p className="text-xs text-muted">{s.product_name} · {s.sender_name} → {s.receiver_name}</p>
                  </div>
                  <span className={`badge ${statusBadgeClass[s.status] || 'badge-default'}`}>{s.status.replace('_', ' ')}</span>
                </Link>
              ))
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Batches</h2>
            <Link to="/inventory" className="link-accent text-muted-sm">Inventory</Link>
          </div>
          <div className="list-divide">
            {myBatches.length === 0 ? (
              <p className="card-padding text-muted-sm">No batches.</p>
            ) : (
              myBatches.map((b) => (
                <Link key={b.id} to={`/batches/${b.id}`} className="list-item" style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div>
                    <p className="text-muted-sm" style={{ fontFamily: 'monospace', color: 'var(--text)' }}>{b.batch_number}</p>
                    <p className="text-xs text-muted">{b.product_name} · Exp {b.expiry_date?.slice(0, 10)}</p>
                  </div>
                  <span className={`badge ${statusBadgeClass[b.status] || 'badge-default'}`}>{b.status}</span>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
