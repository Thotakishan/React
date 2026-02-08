import { useState, useEffect } from 'react';
import { api } from '../context/AuthContext';

export default function CreateShipmentModal({ batchId, batchNumber, onClose, onCreated }) {
  const [organizations, setOrganizations] = useState([]);
  const [receiverOrgId, setReceiverOrgId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api('/organizations')
      .then((r) => r.json())
      .then((d) => {
        setOrganizations(d.organizations || []);
        if (d.organizations?.length) setReceiverOrgId(d.organizations[0].id);
      })
      .catch(console.error);
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!receiverOrgId) return;
    setError('');
    setLoading(true);
    try {
      const res = await api('/shipments', {
        method: 'POST',
        body: JSON.stringify({ batchId, receiverOrgId, notes: notes || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create shipment');
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="card-title" style={{ margin: 0 }}>New shipment — {batchNumber}</h2>
          <button type="button" onClick={onClose} className="modal-close">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-body">
          <div className="form-group">
            <label className="form-label form-label-muted">Receiver organization *</label>
            <select
              required
              value={receiverOrgId}
              onChange={(e) => setReceiverOrgId(e.target.value)}
              className="form-select"
            >
              {organizations.map((o) => (
                <option key={o.id} value={o.id}>{o.name} ({o.type})</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label form-label-muted">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="form-textarea"
              placeholder="Optional notes"
            />
          </div>
          {error && <p className="text-muted-sm text-error">{error}</p>}
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn btn-primary flex-1">{loading ? 'Creating...' : 'Create shipment'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
