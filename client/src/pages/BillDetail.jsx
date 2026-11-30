import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  RefreshCw,
  Printer,
  Paperclip,
  Pencil,
  Trash2,
  Send,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import FlagList from '../components/FlagList';
import { formatINR, shortBillId } from '../components/BillTable';

const BillDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [bill, setBill] = useState(null);
  const [items, setItems] = useState([]);
  const [latestAuditRun, setLatestAuditRun] = useState(null);
  const [auditResults, setAuditResults] = useState([]);
  const [auditHistory, setAuditHistory] = useState([]);
  const [notes, setNotes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [auditing, setAuditing] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [noteText, setNoteText] = useState('');
  const [noteAction, setNoteAction] = useState('COMMENT');
  const [submittingNote, setSubmittingNote] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadBillDetail = useCallback(async () => {
    setError('');
    try {
      const [detailRes, historyRes] = await Promise.all([
        api.get(`/bills/${id}`),
        api.get(`/bills/${id}/audits`),
      ]);
      setBill(detailRes.data.bill);
      setItems(detailRes.data.items || []);
      setLatestAuditRun(detailRes.data.latestAuditRun);
      setAuditResults(detailRes.data.auditResults || []);
      setNotes(detailRes.data.reviewNotes || []);
      setAuditHistory(historyRes.data.auditRuns || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load bill details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBillDetail();
  }, [loadBillDetail]);

  const handleRunAudit = async () => {
    setAuditing(true);
    setError('');
    setMessage('');
    try {
      const res = await api.post(`/bills/${id}/audit`);
      setMessage(res.data.message || 'Audit completed successfully.');
      await loadBillDetail();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to execute audit.');
    } finally {
      setAuditing(false);
    }
  };

  const handleSelectRun = async (runId) => {
    try {
      const res = await api.get(`/audits/${runId}`);
      setLatestAuditRun(res.data.auditRun);
      setAuditResults(res.data.auditResults || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load selected audit run.');
    }
  };

  const handleViewDocument = async () => {
    try {
      const res = await api.get(`/bills/${id}/file`, { responseType: 'blob' });
      const fileUrl = URL.createObjectURL(res.data);
      window.open(fileUrl, '_blank', 'noopener,noreferrer');
    } catch {
      setError('Could not retrieve attached document.');
    }
  };

  const handleDeleteBill = async () => {
    setDeleting(true);
    try {
      await api.delete(`/bills/${id}`);
      navigate('/bills');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete bill.');
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSubmittingNote(true);
    setError('');
    try {
      const res = await api.post(`/bills/${id}/notes`, {
        note_text: noteText.trim(),
        action: noteAction,
      });
      setNotes((prev) => [...prev, res.data.note]);
      setNoteText('');
      setNoteAction('COMMENT');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to post note.');
    } finally {
      setSubmittingNote(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-center">
        <div className="spinner" />
      </div>
    );
  }

  if (!bill) {
    return (
      <div className="panel panel-pad">
        <div className="alert alert-error">
          <AlertCircle size={16} />
          <span>{error || 'Bill not found.'}</span>
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => navigate('/bills')}>
          <ArrowLeft size={14} /> Back to Bills
        </button>
      </div>
    );
  }

  const affectedItemMap = {};
  for (const res of auditResults) {
    if (res.line_item_id && res.outcome !== 'PASS') {
      const key = typeof res.line_item_id === 'object' ? res.line_item_id._id : res.line_item_id;
      if (!affectedItemMap[key]) affectedItemMap[key] = [];
      affectedItemMap[key].push(res);
    }
  }

  const isOwnerOrAdmin =
    user?.role === 'ADMIN' || (bill.owner_id?._id || bill.owner_id) === user?.user_id;

  const canResolveOrEscalate = user?.role === 'REVIEWER' || user?.role === 'ADMIN';

  return (
    <div className="stack" style={{ gap: 20 }}>
      {/* Executive Header */}
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              {shortBillId(bill._id)}
            </span>
            <h1 style={{ fontSize: 24 }}>{bill.bill_reference}</h1>
            <StatusBadge status={bill.status} />
          </div>
          <p className="page-subtitle">
            {bill.provider_name} &middot;{' '}
            {bill.bill_date
              ? new Date(bill.bill_date).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : 'No date'}
            {bill.owner_id?.name ? ` · Submitted by ${bill.owner_id.name}` : ''}
          </p>
        </div>

        <div className="page-actions">
          <button type="button" className="btn btn-primary" disabled={auditing} onClick={handleRunAudit}>
            <RefreshCw size={14} strokeWidth={2} />
            <span>{auditing ? 'Auditing...' : latestAuditRun ? 'Re-run Audit' : 'Run Audit'}</span>
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate(`/reports/${bill._id}`)}>
            <Printer size={14} strokeWidth={1.8} />
            <span>Report</span>
          </button>
          {bill.file_uri && (
            <button type="button" className="btn btn-secondary" onClick={handleViewDocument}>
              <Paperclip size={14} strokeWidth={1.8} />
              <span>View File</span>
            </button>
          )}
          {isOwnerOrAdmin && (
            <>
              <button type="button" className="btn btn-secondary" onClick={() => navigate(`/bills/${bill._id}/edit`)}>
                <Pencil size={14} strokeWidth={1.8} />
                <span>Edit</span>
              </button>
              {confirmDelete ? (
                <>
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={deleting}
                    onClick={handleDeleteBill}
                  >
                    <Trash2 size={14} strokeWidth={1.8} />
                    <span>{deleting ? 'Deleting...' : 'Confirm Delete'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={deleting}
                    onClick={() => setConfirmDelete(false)}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-danger" onClick={() => setConfirmDelete(true)}>
                  <Trash2 size={14} strokeWidth={1.8} />
                  <span>Delete</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {message && (
        <div className="alert alert-success" style={{ marginBottom: 0 }}>
          <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 0 }}>
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}

      {/* Financial Summary Strip */}
      <section className="kpi-strip" style={{ marginBottom: 0 }}>
        <div className="kpi-cell">
          <div className="kpi-label">Line Subtotal</div>
          <div className="kpi-value mono" style={{ fontSize: 21 }}>{formatINR(bill.subtotal)}</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Tax Total</div>
          <div className="kpi-value mono" style={{ fontSize: 21 }}>{formatINR(bill.tax_total)}</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Discount Total</div>
          <div className="kpi-value mono" style={{ fontSize: 21 }}>-{formatINR(bill.discount_total)}</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Declared Grand Total ({bill.currency || 'INR'})</div>
          <div className="kpi-value mono" style={{ fontSize: 21, color: 'var(--accent)' }}>
            {formatINR(bill.grand_total)}
          </div>
        </div>
      </section>

      {/* Itemized Charges Table */}
      <section className="panel">
        <div className="panel-head">
          <h2>Itemized Charges</h2>
          <span className="panel-head-meta mono">{items.length} line items</span>
        </div>
        {items.length === 0 ? (
          <div className="empty-box" style={{ padding: 28 }}>
            <p style={{ fontSize: 13 }}>No line items recorded for this bill.</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th style={{ width: 42 }}>#</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th className="text-right">Qty</th>
                  <th className="text-right">Unit Price</th>
                  <th className="text-right">Tax</th>
                  <th className="text-right">Discount</th>
                  <th className="text-right">Line Total</th>
                  <th>Audit Check</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => {
                  const flags = affectedItemMap[item._id] || [];
                  const hasFlag = flags.some((f) => f.outcome === 'FLAG');
                  const hasReview = flags.some((f) => f.outcome === 'REVIEW' || f.outcome === 'WARNING');
                  const rowCls = hasFlag ? 'row-flag' : hasReview ? 'row-review' : '';

                  return (
                    <tr key={item._id} className={rowCls}>
                      <td className="mono" style={{ color: 'var(--ink-faint)', fontSize: 12 }}>
                        {idx + 1}
                      </td>
                      <td style={{ fontWeight: flags.length > 0 ? 600 : 500 }}>{item.description}</td>
                      <td style={{ color: 'var(--ink-secondary)' }}>{item.category_id?.name || 'Uncategorized'}</td>
                      <td className="mono text-right">{item.quantity}</td>
                      <td className="mono text-right">{formatINR(item.unit_price)}</td>
                      <td className="mono text-right" style={{ color: 'var(--ink-muted)' }}>
                        {formatINR(item.tax_amount)}
                      </td>
                      <td className="mono text-right" style={{ color: 'var(--ink-muted)' }}>
                        {formatINR(item.discount_amount)}
                      </td>
                      <td className="mono text-right" style={{ fontWeight: 600 }}>
                        {formatINR(item.line_total)}
                      </td>
                      <td>
                        {flags.length > 0 ? (
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                            {flags.map((f, i) => (
                              <span key={i} title={f.message} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <StatusBadge status={f.outcome} />
                                <span className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                                  {f.rule_id}
                                </span>
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--status-clean-ink)', fontWeight: 500 }}>
                            Pass
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Bottom 2-Column Split: Rule Outcomes & Reviewer Notes */}
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Audit Rule Outcomes</h2>
              {latestAuditRun && (
                <div className="panel-head-meta" style={{ marginTop: 2 }}>
                  Executed {new Date(latestAuditRun.started_at).toLocaleString('en-IN')}
                  {latestAuditRun.executed_by?.name ? ` by ${latestAuditRun.executed_by.name}` : ''} &middot;{' '}
                  <span className="mono">{latestAuditRun.total_flags} non-pass</span>
                </div>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {auditHistory.length > 1 && (
                <select
                  className="select"
                  style={{ width: 'auto', padding: '5px 8px', fontSize: 12 }}
                  value={latestAuditRun?._id || ''}
                  onChange={(e) => handleSelectRun(e.target.value)}
                >
                  {auditHistory.map((run, idx) => (
                    <option key={run._id} value={run._id}>
                      Run #{auditHistory.length - idx} ({run.overall_status})
                    </option>
                  ))}
                </select>
              )}
              {latestAuditRun && <StatusBadge status={latestAuditRun.overall_status} />}
            </div>
          </div>

          {latestAuditRun ? (
            <FlagList results={auditResults} />
          ) : (
            <div className="empty-box" style={{ padding: 32 }}>
              <p style={{ fontSize: 13 }}>
                No audit runs yet. Click <strong>Run Audit</strong> above to evaluate all active rules.
              </p>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Reviewer Notes</h2>
            <span className="panel-head-meta mono">{notes.length} entries</span>
          </div>
          <div className="panel-pad">
            {notes.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginBottom: 16 }}>
                No reviewer notes recorded on this bill yet.
              </p>
            ) : (
              <div className="timeline" style={{ marginBottom: 18 }}>
                {notes.map((n) => {
                  const tone =
                    n.action === 'RESOLVE'
                      ? 'is-resolve'
                      : n.action === 'ESCALATE'
                      ? 'is-escalate'
                      : 'is-comment';
                  return (
                    <div key={n._id} className={`timeline-item ${tone}`}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                          <strong style={{ color: 'var(--ink-primary)' }}>{n.author_id?.name || 'User'}</strong>{' '}
                          ({n.author_id?.role || 'USER'})
                        </div>
                        <StatusBadge status={n.action} />
                      </div>
                      <p style={{ fontSize: 13, color: 'var(--ink-secondary)', lineHeight: 1.5 }}>{n.note_text}</p>
                      <div style={{ fontSize: 11, color: 'var(--ink-faint)', marginTop: 6 }}>
                        {new Date(n.created_at).toLocaleString('en-IN')}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <form onSubmit={handleAddNote} className="stack" style={{ gap: 10 }}>
              <div className="field">
                <label htmlFor="note-input">Add a note</label>
                <textarea
                  id="note-input"
                  className="textarea"
                  rows={3}
                  placeholder="Record verification findings, billing desk response, or resolution..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                {canResolveOrEscalate ? (
                  <select
                    className="select"
                    style={{ width: 'auto', padding: '6px 10px', fontSize: 12.5 }}
                    value={noteAction}
                    onChange={(e) => setNoteAction(e.target.value)}
                  >
                    <option value="COMMENT">Comment</option>
                    <option value="RESOLVE">Resolve Exception</option>
                    <option value="ESCALATE">Escalate Case</option>
                  </select>
                ) : (
                  <span style={{ fontSize: 11.5, color: 'var(--ink-faint)' }}>
                    Posting as comment
                  </span>
                )}

                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={submittingNote || !noteText.trim()}
                >
                  <Send size={13} strokeWidth={2} />
                  <span>{submittingNote ? 'Posting...' : 'Post Note'}</span>
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
};

export default BillDetail;
