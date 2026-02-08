import { useState, useEffect } from 'react';
import { api } from '../context/AuthContext';

export default function AdminReports() {
  const [dashboard, setDashboard] = useState(null);
  const [compliance, setCompliance] = useState(null);
  const [traceBatchId, setTraceBatchId] = useState('');
  const [traceResult, setTraceResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [traceLoading, setTraceLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      api('/reports/dashboard').then((r) => r.json()),
      api('/reports/compliance').then((r) => r.json()),
    ])
      .then(([d, c]) => {
        setDashboard(d);
        setCompliance(c);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  async function fetchTraceability() {
    if (!traceBatchId.trim()) return;
    setTraceLoading(true);
    setTraceResult(null);
    try {
      const res = await api(`/reports/traceability?batchId=${encodeURIComponent(traceBatchId.trim())}`);
      const data = await res.json();
      if (res.ok) setTraceResult(data);
      else setTraceResult({ error: data.error });
    } catch (e) {
      setTraceResult({ error: e.message });
    } finally {
      setTraceLoading(false);
    }
  }

  if (loading) return <div className="loading text-muted">Loading reports...</div>;

  const summary = dashboard?.summary || {};
  const recent = dashboard?.recentShipments || [];
  const expiring = dashboard?.expiringBatches || [];
  const orgs = compliance?.organizations || [];
  const expiredBatches = compliance?.expiredBatches || [];

  return (
    <div className="space-y-8">
      <div className="card card-padding">
        <h1 className="page-title">Admin Reports</h1>
        <p className="page-subtitle text-muted">Compliance and traceability — FDA/WHO-style monitoring</p>
        <div className="flex flex-wrap gap-2 mt-3">
          <span className="badge-muted">Regulatory view</span>
          <span className="badge-muted">Chain of custody</span>
        </div>
      </div>

      <div className="grid-4">
        <div className="card card-padding">
          <p className="text-muted-sm">Total batches</p>
          <p className="stat-value">{summary.totalBatches ?? 0}</p>
        </div>
        <div className="card card-padding">
          <p className="text-muted-sm">Total shipments</p>
          <p className="stat-value">{summary.totalShipments ?? 0}</p>
        </div>
        <div className="card card-padding">
          <p className="text-muted-sm">In transit</p>
          <p className="stat-value text-cyan">{summary.shipmentsByStatus?.in_transit ?? 0}</p>
        </div>
        <div className="card card-padding">
          <p className="text-muted-sm">Delivered</p>
          <p className="stat-value accent" style={{ color: 'var(--accent)' }}>{summary.shipmentsByStatus?.delivered ?? 0}</p>
        </div>
      </div>

      <div className="card card-padding-lg">
        <h2 className="card-title mb-4">End-to-end traceability</h2>
        <p className="text-muted text-muted-sm mb-3">Enter a batch ID or batch number to view full chain of custody (manufacturer → distributor → retailer).</p>
        <div className="flex gap-2">
          <input
            type="text"
            value={traceBatchId}
            onChange={(e) => setTraceBatchId(e.target.value)}
            placeholder="Batch UUID or batch number"
            className="form-input flex-1"
            style={{ fontFamily: 'monospace' }}
          />
          <button type="button" onClick={fetchTraceability} disabled={traceLoading} className="btn btn-primary">
            {traceLoading ? '...' : 'Generate'}
          </button>
        </div>
        {traceResult && (
          <div className="mt-4 card-padding card" style={{ backgroundColor: 'var(--input-bg)' }}>
            {traceResult.error ? (
              <p className="text-error">{traceResult.error}</p>
            ) : (
              <div>
                <p className="text-muted-sm" style={{ color: 'var(--text)' }}>Batch: {traceResult.batch?.batch_number} — {traceResult.batch?.product_name}</p>
                <p className="text-muted text-xs mt-1">Manufacturer: {traceResult.batch?.manufacturer_name} (License: {traceResult.batch?.license_number || 'N/A'})</p>
                <p className="text-muted text-xs mt-2">Shipments in chain: {traceResult.chain?.length ?? 0}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid-2-lg">
        <div className="card max-h-80">
          <h2 className="card-header card-title" style={{ margin: 0 }}>Recent shipments</h2>
          <div className="list-divide" style={{ maxHeight: '20rem', overflowY: 'auto' }}>
            {recent.length === 0 ? (
              <p className="card-padding text-muted-sm">No shipments.</p>
            ) : (
              recent.map((s) => (
                <div key={s.id} className="list-item">
                  <div>
                    <p className="text-muted-sm" style={{ fontFamily: 'monospace', color: 'var(--text)' }}>{s.shipment_code}</p>
                    <p className="text-xs text-muted">{s.sender_name} → {s.receiver_name}</p>
                  </div>
                  <span className="text-xs text-muted">{s.status}</span>
                </div>
              ))
            )}
          </div>
        </div>
        <div className="card max-h-80">
          <h2 className="card-header card-title" style={{ margin: 0 }}>Expiring within 90 days</h2>
          <div className="list-divide" style={{ maxHeight: '20rem', overflowY: 'auto' }}>
            {expiring.length === 0 ? (
              <p className="card-padding text-muted-sm">None.</p>
            ) : (
              expiring.map((b) => (
                <div key={b.id} className="list-item">
                  <div>
                    <p className="text-muted-sm" style={{ fontFamily: 'monospace', color: 'var(--text)' }}>{b.batch_number}</p>
                    <p className="text-xs text-muted">{b.product_name} · Exp {b.expiry_date?.slice(0, 10)}</p>
                  </div>
                  <span className="text-xs text-amber">Expiring soon</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="card-header card-title" style={{ margin: 0 }}>Compliance overview</h2>
        <div className="card-padding grid-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(12rem, 1fr))' }}>
          <div>
            <p className="text-muted-sm">Organizations</p>
            <p style={{ color: 'var(--text)', fontWeight: 500 }}>{orgs.length}</p>
          </div>
          <div>
            <p className="text-muted-sm">Expired batches in system</p>
            <p className="text-error" style={{ fontWeight: 500 }}>{compliance?.complianceIssues?.expiredBatchesInSystem ?? 0}</p>
          </div>
        </div>
        {expiredBatches.length > 0 && (
          <div className="card-padding" style={{ paddingTop: 0 }}>
            <p className="text-muted-sm mb-2">Expired batches (do not dispense)</p>
            <ul className="text-muted text-muted-sm" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {expiredBatches.map((b) => (
                <li key={b.id} style={{ marginBottom: '0.25rem' }}>{b.batch_number} — {b.product_name} (Exp: {b.expiry_date?.slice(0, 10)})</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
