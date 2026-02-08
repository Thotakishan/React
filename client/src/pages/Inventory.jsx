import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../context/AuthContext';
import CreateBatchModal from '../components/CreateBatchModal';

const statusBadgeClass = {
  created: 'badge badge-created',
  dispatched: 'badge badge-dispatched',
  in_transit: 'badge badge-in_transit',
  received: 'badge badge-received',
  recalled: 'badge badge-recalled',
};

function isExpiringSoon(expiryDate) {
  if (!expiryDate) return false;
  const exp = new Date(expiryDate);
  const in90 = new Date();
  in90.setDate(in90.getDate() + 90);
  return exp <= in90 && exp >= new Date();
}

function isExpired(expiryDate) {
  return expiryDate && new Date(expiryDate) < new Date();
}

export default function Inventory() {
  const { user } = useAuth();
  const [inventory, setInventory] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateBatch, setShowCreateBatch] = useState(false);

  function load() {
    Promise.all([
      api('/inventory').then((r) => r.json()),
      api('/batches').then((r) => r.json()),
    ])
      .then(([inv, b]) => {
        setInventory(inv.inventory || []);
        setBatches(b.batches || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }

  useEffect(() => load(), []);

  if (loading) return <div className="loading text-muted">Loading inventory...</div>;

  const canCreateBatch = user?.role === 'manufacturer';
  const expiringCount = [...batches, ...inventory].filter((x) => isExpiringSoon(x.expiry_date)).length;
  const expiredCount = [...batches, ...inventory].filter((x) => isExpired(x.expiry_date)).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap flex-items-center flex-between gap-4">
        <div className="card card-padding flex-1 min-w-0">
          <h1 className="page-title">Inventory & Batch Management</h1>
          <p className="page-subtitle text-muted">Batch validation and expiry tracking — verify authenticity before dispense</p>
        </div>
        {canCreateBatch && (
          <button type="button" onClick={() => setShowCreateBatch(true)} className="btn btn-primary flex-shrink-0">
            + New batch
          </button>
        )}
      </div>

      {(expiringCount > 0 || expiredCount > 0) && (
        <div className="card card-padding flex flex-wrap flex-items-center gap-4" style={{ borderColor: 'var(--bg-card)' }}>
          {expiredCount > 0 && <span className="text-error text-muted-sm">{expiredCount} expired — do not dispense</span>}
          {expiringCount > 0 && <span className="text-amber text-muted-sm">{expiringCount} expiring within 90 days</span>}
        </div>
      )}

      {user?.role === 'manufacturer' && batches.length > 0 && (
        <div className="card">
          <h2 className="card-header card-title" style={{ margin: 0 }}>My batches</h2>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Batch #</th>
                  <th>Product</th>
                  <th>Quantity</th>
                  <th>Manufacture</th>
                  <th>Expiry</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {batches.map((b) => (
                  <tr key={b.id}>
                    <td className="cell-mono" style={{ color: 'var(--text)' }}>{b.batch_number}</td>
                    <td style={{ color: 'var(--text)' }}>{b.product_name}</td>
                    <td className="text-muted">{b.quantity} {b.unit}</td>
                    <td className="text-muted">{b.manufacture_date?.slice(0, 10)}</td>
                    <td>
                      <span className={isExpired(b.expiry_date) ? 'text-error' : isExpiringSoon(b.expiry_date) ? 'text-amber' : 'text-muted'}>
                        {b.expiry_date?.slice(0, 10)}
                      </span>
                    </td>
                    <td><span className={`badge ${statusBadgeClass[b.status] || ''}`}>{b.status}</span></td>
                    <td><Link to={`/batches/${b.id}`} className="link-accent text-muted-sm">View</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card">
        <h2 className="card-header card-title" style={{ margin: 0 }}>
          {user?.role === 'regulatory_admin' ? 'All inventory' : 'My inventory'}
        </h2>
        {inventory.length === 0 ? (
          <p className="card-padding text-muted" style={{ padding: '1.5rem' }}>No inventory records.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  {user?.role === 'regulatory_admin' && <th>Organization</th>}
                  <th>Batch #</th>
                  <th>Product</th>
                  <th>Quantity</th>
                  <th>Expiry</th>
                  <th>Received</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {inventory.map((i) => (
                  <tr key={i.id}>
                    {user?.role === 'regulatory_admin' && <td className="text-muted">{i.organization_name}</td>}
                    <td className="cell-mono" style={{ color: 'var(--text)' }}>{i.batch_number}</td>
                    <td style={{ color: 'var(--text)' }}>{i.product_name}</td>
                    <td className="text-muted">{i.quantity}</td>
                    <td>
                      <span className={isExpired(i.expiry_date) ? 'text-error' : isExpiringSoon(i.expiry_date) ? 'text-amber' : 'text-muted'}>
                        {i.expiry_date?.slice(0, 10)}
                      </span>
                    </td>
                    <td className="text-muted text-muted-sm">{i.received_at?.slice(0, 10)}</td>
                    <td><Link to={`/batches/${i.batch_id}`} className="link-accent text-muted-sm">View batch</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreateBatch && (
        <CreateBatchModal
          onClose={() => setShowCreateBatch(false)}
          onCreated={() => { setShowCreateBatch(false); load(); }}
        />
      )}
    </div>
  );
}
