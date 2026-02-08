import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { api, useAuth } from '../context/AuthContext';
import CreateShipmentModal from '../components/CreateShipmentModal';

export default function BatchDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateShipment, setShowCreateShipment] = useState(false);

  useEffect(() => {
    setError(null);
    api(`/batches/${id}`)
      .then((r) => {
        if (!r.ok) {
          if (r.status === 403 || r.status === 404) return r.json().then((body) => { setError({ status: r.status, message: body?.error || (r.status === 404 ? 'Batch not found.' : 'You do not have access to this batch.') }); });
          throw new Error('Failed to load batch');
        }
        return r.json();
      })
      .then(setData)
      .catch((e) => setError((prev) => prev || { status: 500, message: e.message || 'Failed to load batch.' }))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="loading text-muted">Loading batch...</div>;
  if (error) {
    return (
      <div className="card card-padding-lg text-center">
        <p className="text-error" style={{ fontWeight: 500 }}>{error.status === 404 ? 'Batch not found.' : 'Access denied.'}</p>
        <p className="text-muted text-muted-sm mt-1">{error.message}</p>
        <Link to="/inventory" className="btn btn-primary mt-4">Back to Inventory</Link>
      </div>
    );
  }
  if (!data?.batch) return <div className="text-error">Batch not found.</div>;

  const { batch, shipments } = data;
  const isExpired = batch.expiry_date && new Date(batch.expiry_date) < new Date();
  const canCreateShipment = (user?.role === 'manufacturer' || user?.role === 'distributor');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap flex-between gap-4" style={{ alignItems: 'flex-start' }}>
        <div className="card card-padding flex-1 min-w-0">
          <h1 className="page-title">Batch: {batch.batch_number}</h1>
          <p className="page-subtitle text-muted">{batch.product_name} {batch.product_code && `(${batch.product_code})`}</p>
          <p className="text-xs mt-2" style={{ color: 'var(--border)' }}>Scan QR to verify batch and view chain of custody</p>
        </div>
        <div className="flex flex-items-center gap-3 flex-shrink-0">
          <div className="qr-wrap">
            <QRCodeSVG value={batch.batch_number} size={80} level="M" />
          </div>
          {canCreateShipment && (
            <button type="button" onClick={() => setShowCreateShipment(true)} className="btn btn-primary">
              Create shipment
            </button>
          )}
        </div>
      </div>

      <div className="grid-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(12rem, 1fr))' }}>
        <div className="card card-padding">
          <p className="text-muted-sm">Manufacturer</p>
          <p className="mt-1" style={{ color: 'var(--text)', fontWeight: 500 }}>{batch.manufacturer_name}</p>
          {batch.manufacturer_license && <p className="text-xs text-muted mt-1">License: {batch.manufacturer_license}</p>}
        </div>
        <div className="card card-padding">
          <p className="text-muted-sm">Quantity</p>
          <p className="mt-1" style={{ color: 'var(--text)', fontWeight: 500 }}>{batch.quantity} {batch.unit}</p>
        </div>
        <div className="card card-padding">
          <p className="text-muted-sm">Manufacture date</p>
          <p className="mt-1" style={{ color: 'var(--text)' }}>{batch.manufacture_date?.slice(0, 10)}</p>
        </div>
        <div className="card card-padding">
          <p className="text-muted-sm">Expiry date</p>
          <p className={`mt-1 ${isExpired ? 'text-error' : ''}`} style={!isExpired ? { color: 'var(--text)' } : {}}>{batch.expiry_date?.slice(0, 10)}</p>
          <span className={`badge inline-block mt-1 ${isExpired ? 'badge-recalled' : 'badge-default'}`}>{batch.status}</span>
        </div>
      </div>

      <div className="card">
        <h2 className="card-header card-title" style={{ margin: 0 }}>Shipments (chain of custody)</h2>
        {!shipments?.length ? (
          <p className="card-padding text-muted">No shipments yet.</p>
        ) : (
          <ul className="list-divide" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {shipments.map((s) => (
              <li key={s.id} className="list-item">
                <div>
                  <Link to={`/shipments/${s.id}`} className="link-accent" style={{ fontFamily: 'monospace' }}>{s.shipment_code}</Link>
                  <p className="text-xs text-muted mt-1">{s.sender_name} → {s.receiver_name}</p>
                </div>
                <span className="text-xs text-muted">{s.status}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {showCreateShipment && (
        <CreateShipmentModal
          batchId={batch.id}
          batchNumber={batch.batch_number}
          onClose={() => setShowCreateShipment(false)}
          onCreated={() => { setShowCreateShipment(false); api(`/batches/${id}`).then((r) => r.json()).then(setData); }}
        />
      )}
    </div>
  );
}
