import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { api, useAuth } from '../context/AuthContext';

const statusBadgeClass = {
  pending: 'badge badge-pending',
  dispatched: 'badge badge-dispatched',
  in_transit: 'badge badge-in_transit',
  delivered: 'badge badge-delivered',
  cancelled: 'badge badge-cancelled',
};

export default function ShipmentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState(null);

  function load() {
    setError(null);
    return api(`/shipments/${id}`)
      .then((r) => {
        if (!r.ok) {
          if (r.status === 403 || r.status === 404) return r.json().then((body) => { setError({ status: r.status, message: body?.error || (r.status === 404 ? 'Shipment not found.' : 'You do not have access to this shipment.') }); });
          throw new Error('Failed to load shipment');
        }
        return r.json();
      })
      .then(setData)
      .catch((e) => { setError((prev) => prev || { status: 500, message: e.message || 'Failed to load shipment.' }); })
      .finally(() => setLoading(false));
  }

  useEffect(() => load(), [id]);

  async function handleStatusUpdate(e) {
    e.preventDefault();
    if (!newStatus) return;
    setUpdating(true);
    try {
      const res = await api(`/shipments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus, location: location || undefined, description: description || undefined }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      setNewStatus('');
      setLocation('');
      setDescription('');
      load();
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdating(false);
    }
  }

  if (loading) return <div className="loading text-muted">Loading shipment...</div>;
  if (error) {
    return (
      <div className="card card-padding-lg text-center">
        <p className="text-error" style={{ fontWeight: 500 }}>{error.status === 404 ? 'Shipment not found.' : 'Access denied.'}</p>
        <p className="text-muted text-muted-sm mt-1">{error.message}</p>
        <Link to="/track" className="btn btn-primary mt-4">Back to Track</Link>
      </div>
    );
  }
  if (!data?.shipment) return <div className="text-error">Shipment not found.</div>;

  const { shipment, events } = data;
  const isSenderOrReceiver = shipment.sender_org_id === user?.organization_id || shipment.receiver_org_id === user?.organization_id;
  const canUpdateStatus = ['manufacturer', 'distributor', 'retailer'].includes(user?.role) && isSenderOrReceiver && !['delivered', 'cancelled'].includes(shipment.status);
  const nextStatuses = {
    pending: ['dispatched', 'cancelled'],
    dispatched: ['in_transit', 'cancelled'],
    in_transit: ['delivered'],
  }[shipment.status] || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap flex-between gap-4" style={{ alignItems: 'flex-start' }}>
        <div className="card card-padding flex-1 min-w-0">
          <h1 className="page-title" style={{ fontFamily: 'monospace' }}>{shipment.shipment_code}</h1>
          <p className="page-subtitle text-muted">{shipment.product_name}</p>
          <Link to={`/batches/${shipment.batch_id}`} className="link-accent text-muted-sm mt-1">Batch: {shipment.batch_number}</Link>
          <p className="text-xs mt-2" style={{ color: 'var(--border)' }}>Scan QR to verify shipment and view timeline</p>
        </div>
        <div className="qr-wrap flex-shrink-0">
          <QRCodeSVG value={shipment.shipment_code} size={96} level="M" />
        </div>
      </div>

      <div className="grid-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(12rem, 1fr))' }}>
        <div className="card card-padding">
          <p className="text-muted-sm">Status</p>
          <span className={`badge inline-block mt-1 ${statusBadgeClass[shipment.status] || 'badge-default'}`} style={{ fontSize: '0.875rem' }}>
            {shipment.status?.replace('_', ' ')}
          </span>
        </div>
        <div className="card card-padding">
          <p className="text-muted-sm">From</p>
          <p className="mt-1" style={{ color: 'var(--text)', fontWeight: 500 }}>{shipment.sender_name}</p>
          {shipment.sender_address && <p className="text-xs text-muted mt-1">{shipment.sender_address}</p>}
        </div>
        <div className="card card-padding">
          <p className="text-muted-sm">To</p>
          <p className="mt-1" style={{ color: 'var(--text)', fontWeight: 500 }}>{shipment.receiver_name}</p>
          {shipment.receiver_address && <p className="text-xs text-muted mt-1">{shipment.receiver_address}</p>}
        </div>
        <div className="card card-padding">
          <p className="text-muted-sm">Expiry</p>
          <p className="mt-1" style={{ color: 'var(--text)' }}>{shipment.expiry_date?.slice(0, 10)}</p>
        </div>
      </div>

      {canUpdateStatus && nextStatuses.length > 0 && (
        <div className="card card-padding">
          <h2 className="card-title mb-3">Update shipment status</h2>
          <form onSubmit={handleStatusUpdate} className="flex flex-wrap flex-items-center gap-3" style={{ alignItems: 'flex-end' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label form-label-muted mb-1">New status</label>
              <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="form-select" style={{ width: 'auto', minWidth: '8rem' }}>
                <option value="">Select</option>
                {nextStatuses.map((s) => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label form-label-muted mb-1">Location</label>
              <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Optional" className="form-input w-40" />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label form-label-muted mb-1">Description</label>
              <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional" className="form-input w-48" />
            </div>
            <button type="submit" disabled={!newStatus || updating} className="btn btn-primary">
              {updating ? 'Updating...' : 'Update'}
            </button>
          </form>
        </div>
      )}

      <div className="card">
        <h2 className="card-header card-title" style={{ margin: 0 }}>Shipment timeline</h2>
        <ul className="list-divide" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {events?.length === 0 ? (
            <li className="card-padding text-muted">No events yet.</li>
          ) : (
            events?.map((ev) => (
              <li key={ev.id} className="list-item flex flex-wrap flex-items-center gap-3">
                <span className="text-muted text-muted-sm" style={{ fontFamily: 'monospace', flexShrink: 0 }}>{ev.created_at?.slice(0, 19)}</span>
                <span className={`badge ${statusBadgeClass[ev.event_type] || 'badge-default'}`}>{ev.event_type?.replace('_', ' ')}</span>
                {ev.location && <span className="text-muted-sm" style={{ color: 'var(--text)' }}>@ {ev.location}</span>}
                {ev.description && <span className="text-muted text-muted-sm">— {ev.description}</span>}
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
