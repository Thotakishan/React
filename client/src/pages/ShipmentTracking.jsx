import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../context/AuthContext';

const statusBadgeClass = {
  pending: 'badge badge-pending',
  dispatched: 'badge badge-dispatched',
  in_transit: 'badge badge-in_transit',
  delivered: 'badge badge-delivered',
  cancelled: 'badge badge-cancelled',
};

export default function ShipmentTracking() {
  const [code, setCode] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [shipments, setShipments] = useState([]);

  useEffect(() => {
    api('/shipments')
      .then((r) => r.json())
      .then((d) => setShipments(d.shipments || []))
      .catch(console.error);
  }, []);

  async function handleLookup(e) {
    e?.preventDefault();
    if (!code.trim()) return;
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const res = await api(`/shipments/code/${encodeURIComponent(code.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Not found');
      setResult(data);
    } catch (err) {
      setError(err.message || 'Shipment not found');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="card card-padding">
        <h1 className="page-title">Shipment Tracking</h1>
        <p className="page-subtitle text-muted">Track by shipment code or scan QR / barcode — verify product authenticity</p>
        <p className="text-xs mt-2" style={{ color: 'var(--border)' }}>Enter code or scan the QR on the shipment label to view chain of custody and expiry.</p>
      </div>

      <div className="grid-2-lg">
        <div className="card card-padding-lg">
          <h2 className="card-title mb-4">Look up by code</h2>
          <form onSubmit={handleLookup} className="flex gap-2">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. SHDEMOXXXXX"
              className="form-input flex-1"
              style={{ fontFamily: 'monospace' }}
            />
            <button type="submit" disabled={loading} className="btn btn-primary">
              {loading ? '...' : 'Track'}
            </button>
          </form>
          {error && <p className="text-muted-sm text-error mt-2">{error}</p>}
        </div>

        <div className="card card-padding-lg">
          <h2 className="card-title mb-4">My shipments (scan code)</h2>
          <div className="flex flex-col gap-3 max-h-64">
            {shipments.slice(0, 10).map((s) => (
              <div key={s.id} className="flex flex-items-center gap-3 card-padding card" style={{ backgroundColor: 'rgba(var(--bg-rgb, 0,0,0), 0.5)', borderColor: 'rgba(var(--border-rgb, 100,100,100), 0.5)' }}>
                <QRCodeSVG value={s.shipment_code} size={48} level="M" className="qr-wrap" style={{ padding: '0.25rem' }} />
                <div className="flex-1 min-w-0">
                  <Link to={`/shipments/${s.id}`} className="link-accent text-muted-sm truncate block" style={{ fontFamily: 'monospace' }}>{s.shipment_code}</Link>
                  <p className="text-xs text-muted truncate">{s.product_name}</p>
                </div>
                <span className={`badge flex-shrink-0 ${statusBadgeClass[s.status] || 'badge-default'}`}>{s.status.replace('_', ' ')}</span>
              </div>
            ))}
            {shipments.length === 0 && <p className="text-muted text-muted-sm">No shipments.</p>}
          </div>
        </div>
      </div>

      {result && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Track result: {result.shipment?.shipment_code}</h2>
            <Link to={`/shipments/${result.shipment?.id}`} className="link-accent text-muted-sm">Open full details →</Link>
          </div>
          <div className="card-padding grid-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(12rem, 1fr))' }}>
            <div>
              <p className="text-muted-sm">Product</p>
              <p style={{ color: 'var(--text)', fontWeight: 500 }}>{result.shipment?.product_name}</p>
              <p className="text-muted-sm mt-2">Batch</p>
              <p className="text-muted" style={{ fontFamily: 'monospace', color: 'var(--text)' }}>{result.shipment?.batch_number}</p>
              <p className="text-muted-sm mt-2">Expiry</p>
              <p style={{ color: 'var(--text)' }}>{result.shipment?.expiry_date?.slice(0, 10)}</p>
            </div>
            <div>
              <p className="text-muted-sm">From → To</p>
              <p style={{ color: 'var(--text)' }}>{result.shipment?.sender_name} → {result.shipment?.receiver_name}</p>
              <p className="text-muted-sm mt-2">Status</p>
              <span className={`badge ${statusBadgeClass[result.shipment?.status] || 'badge-default'}`}>{result.shipment?.status?.replace('_', ' ')}</span>
            </div>
          </div>
          {result.events?.length > 0 && (
            <div className="card-padding" style={{ paddingTop: 0 }}>
              <p className="text-muted-sm mb-2">Events</p>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {result.events.map((ev) => (
                  <li key={ev.id} className="text-muted text-muted-sm" style={{ marginBottom: '0.25rem' }}>
                    <span style={{ color: 'var(--border)' }}>{ev.created_at?.slice(0, 19)}</span> — {ev.event_type}
                    {ev.location && ` @ ${ev.location}`}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
