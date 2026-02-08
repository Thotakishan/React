import { useState } from 'react';
import { api } from '../context/AuthContext';

export default function CreateBatchModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    batchNumber: '',
    productName: '',
    productCode: '',
    quantity: 1000,
    unit: 'units',
    manufactureDate: new Date().toISOString().slice(0, 10),
    expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api('/batches', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          manufactureDate: form.manufactureDate,
          expiryDate: form.expiryDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create batch');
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
          <h2 className="card-title" style={{ margin: 0 }}>Register new batch</h2>
          <button type="button" onClick={onClose} className="modal-close">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-body">
          <div className="form-group">
            <label className="form-label form-label-muted">Batch number *</label>
            <input
              required
              value={form.batchNumber}
              onChange={(e) => setForm((f) => ({ ...f, batchNumber: e.target.value }))}
              className="form-input"
              placeholder="BATCH-2024-002"
              style={{ fontFamily: 'monospace' }}
            />
          </div>
          <div className="form-group">
            <label className="form-label form-label-muted">Product name *</label>
            <input
              required
              value={form.productName}
              onChange={(e) => setForm((f) => ({ ...f, productName: e.target.value }))}
              className="form-input"
              placeholder="Aspirin 100mg"
            />
          </div>
          <div className="form-group">
            <label className="form-label form-label-muted">Product code</label>
            <input
              value={form.productCode}
              onChange={(e) => setForm((f) => ({ ...f, productCode: e.target.value }))}
              className="form-input"
              placeholder="ASP-100"
              style={{ fontFamily: 'monospace' }}
            />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label form-label-muted">Quantity *</label>
              <input
                type="number"
                min={1}
                required
                value={form.quantity}
                onChange={(e) => setForm((f) => ({ ...f, quantity: +e.target.value }))}
                className="form-input"
              />
            </div>
            <div className="form-group">
              <label className="form-label form-label-muted">Unit</label>
              <input
                value={form.unit}
                onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                className="form-input"
                placeholder="tablets"
              />
            </div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label form-label-muted">Manufacture date *</label>
              <input
                type="date"
                required
                value={form.manufactureDate}
                onChange={(e) => setForm((f) => ({ ...f, manufactureDate: e.target.value }))}
                className="form-input"
              />
            </div>
            <div className="form-group">
              <label className="form-label form-label-muted">Expiry date *</label>
              <input
                type="date"
                required
                value={form.expiryDate}
                onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))}
                className="form-input"
              />
            </div>
          </div>
          {error && <p className="text-muted-sm text-error">{error}</p>}
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn btn-primary flex-1">{loading ? 'Creating...' : 'Create batch'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
