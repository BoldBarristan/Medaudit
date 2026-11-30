import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, FileCheck2, X, AlertCircle, ArrowRight } from 'lucide-react';
import api from '../api/axios';

const UploadBill = () => {
  const [file, setFile] = useState(null);
  const [dragover, setDragover] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState({ reference: '', provider: '', date: '' });
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const handleFile = (f) => {
    if (!f) return;
    const validTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!validTypes.includes(f.type)) {
      setError('Unsupported file type. Only PDF, JPG, and PNG files are accepted.');
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      setError('File exceeds the 5 MB maximum size limit.');
      return;
    }
    setError('');
    setFile(f);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragover(false);
    if (e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a bill document before continuing.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (preview.reference) formData.append('bill_reference', preview.reference);
      if (preview.provider) formData.append('provider_name', preview.provider);
      if (preview.date) formData.append('bill_date', preview.date);

      const res = await api.post('/bills', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      navigate(`/bills/${res.data.bill._id}/edit`);
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ maxWidth: 740, margin: '0 auto' }}>
      <div className="page-head">
        <div>
          <h1>Upload Medical Bill</h1>
          <p className="page-subtitle">
            Attach the source invoice (PDF, JPG, or PNG up to 5 MB) to create a draft and review line items.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => navigate('/bills/new')}>
          Enter manually instead
        </button>
      </div>

      <div className="panel panel-pad">
        {error && (
          <div className="alert alert-error">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleUpload} className="stack" style={{ gap: 22 }}>
          <div>
            <div
              className={`dropzone ${dragover ? 'is-dragging' : ''}`}
              style={{ padding: '38px 24px' }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragover(true);
              }}
              onDragLeave={() => setDragover(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              {file ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <FileCheck2 size={30} strokeWidth={1.6} color="var(--status-clean-ink)" />
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink-primary)' }}>{file.name}</div>
                  <div className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    {(file.size / 1024).toFixed(1)} KB &middot; {file.type}
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ marginTop: 6 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setFile(null);
                    }}
                  >
                    <X size={14} /> Remove file
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <UploadCloud size={32} strokeWidth={1.5} color="var(--accent)" />
                  <div style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--ink-primary)' }}>
                    Drag and drop your bill file here
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                    or click to browse &middot; Accepted formats: PDF, JPG, PNG (max 5 MB)
                  </div>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                style={{ display: 'none' }}
                onChange={(e) => handleFile(e.target.files[0])}
              />
            </div>
          </div>

          <div style={{ paddingTop: 18, borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-primary)', marginBottom: 4 }}>
              Optional pre-fill details
            </div>
            <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginBottom: 14 }}>
              You can edit all header fields and itemized charges on the next screen.
            </p>
            <div className="grid-3">
              <div className="field">
                <label htmlFor="up-ref">Bill reference</label>
                <input
                  id="up-ref"
                  className="input"
                  placeholder="e.g. INV-2026-001"
                  value={preview.reference}
                  onChange={(e) => setPreview({ ...preview, reference: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="up-provider">Hospital / provider</label>
                <input
                  id="up-provider"
                  className="input"
                  placeholder="Provider name"
                  value={preview.provider}
                  onChange={(e) => setPreview({ ...preview, provider: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="up-date">Bill date</label>
                <input
                  id="up-date"
                  className="input"
                  type="date"
                  value={preview.date}
                  onChange={(e) => setPreview({ ...preview, date: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/dashboard')}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={uploading || !file}>
              <span>{uploading ? 'Uploading...' : 'Upload & Continue'}</span>
              {!uploading && <ArrowRight size={15} strokeWidth={2} />}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UploadBill;
