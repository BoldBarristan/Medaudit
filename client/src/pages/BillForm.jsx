import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Paperclip, Save, Play, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../api/axios';
import LineItemEditor from '../components/LineItemEditor';
import { formatINR } from '../components/BillTable';

const paiseToInput = (paise) => {
  if (paise === null || paise === undefined) return '';
  return (Number(paise) / 100).toFixed(2);
};

const BillForm = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    bill_reference: '',
    provider_name: '',
    bill_date: new Date().toISOString().split('T')[0],
    currency: 'INR',
    tax_total: '0.00',
    discount_total: '0.00',
    grand_total: '',
  });

  const [items, setItems] = useState([
    { description: '', quantity: 1, unit_price: '', category_id: '', tax_amount: '0', discount_amount: '0' },
  ]);
  const [categories, setCategories] = useState([]);
  const [attachedFile, setAttachedFile] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        const catRes = await api.get('/categories');
        setCategories(catRes.data.categories || []);

        if (isEdit) {
          const billRes = await api.get(`/bills/${id}`);
          const { bill, items: billItems } = billRes.data;
          setForm({
            bill_reference: bill.bill_reference || '',
            provider_name: bill.provider_name || '',
            bill_date: bill.bill_date ? new Date(bill.bill_date).toISOString().split('T')[0] : '',
            currency: bill.currency || 'INR',
            tax_total: paiseToInput(bill.tax_total),
            discount_total: paiseToInput(bill.discount_total),
            grand_total: paiseToInput(bill.grand_total),
          });
          if (bill.file_original_name) {
            setAttachedFile(bill.file_original_name);
          }
          if (billItems && billItems.length > 0) {
            setItems(
              billItems.map((it) => ({
                description: it.description || '',
                quantity: it.quantity ?? 1,
                unit_price: paiseToInput(it.unit_price),
                category_id: it.category_id?._id || it.category_id || '',
                tax_amount: paiseToInput(it.tax_amount),
                discount_amount: paiseToInput(it.discount_amount),
              }))
            );
          } else {
            setItems([
              { description: '', quantity: 1, unit_price: '', category_id: '', tax_amount: '0', discount_amount: '0' },
            ]);
          }
        }
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load bill data.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, isEdit]);

  const calculateItemsTotals = () => {
    let subtotalPaise = 0;
    let taxPaise = 0;
    let discountPaise = 0;
    for (const item of items) {
      const qty = Number(item.quantity) || 0;
      const pricePaise = Math.round((Number(item.unit_price) || 0) * 100);
      const tPaise = Math.round((Number(item.tax_amount) || 0) * 100);
      const dPaise = Math.round((Number(item.discount_amount) || 0) * 100);
      subtotalPaise += Math.round(qty * pricePaise);
      taxPaise += tPaise;
      discountPaise += dPaise;
    }
    return {
      subtotalPaise,
      taxPaise,
      discountPaise,
      grandTotalPaise: subtotalPaise + taxPaise - discountPaise,
    };
  };

  const totals = calculateItemsTotals();
  const declaredPaise = Math.round((Number(form.grand_total) || 0) * 100);
  const deltaPaise = Math.abs(totals.grandTotalPaise - declaredPaise);

  const applyCalculatedTotal = () => {
    setForm((prev) => ({
      ...prev,
      tax_total: paiseToInput(totals.taxPaise),
      discount_total: paiseToInput(totals.discountPaise),
      grand_total: paiseToInput(totals.grandTotalPaise),
    }));
  };

  const validateForm = (isDraft) => {
    const errs = {};
    if (!form.bill_reference.trim()) errs.bill_reference = 'Bill reference / invoice number is required';
    if (!form.provider_name.trim()) errs.provider_name = 'Hospital / provider name is required';
    if (!form.bill_date) errs.bill_date = 'Bill date is required';
    if (form.grand_total === '' || isNaN(Number(form.grand_total)) || Number(form.grand_total) < 0) {
      errs.grand_total = 'Valid non-negative declared grand total is required';
    }
    if (!isDraft) {
      if (items.length === 0) {
        errs.items = 'At least one line item is required to submit for audit';
      } else {
        const missingDesc = items.some((i) => !i.description.trim());
        const invalidPrice = items.some(
          (i) => i.unit_price === '' || isNaN(Number(i.unit_price)) || Number(i.unit_price) < 0
        );
        if (missingDesc) errs.items = 'Every line item must have a description';
        else if (invalidPrice) errs.items = 'Every line item must have a valid non-negative unit price';
      }
    }
    setValidationErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (runAuditAfter = false) => {
    setError('');
    const isDraft = !runAuditAfter;
    if (!validateForm(isDraft)) return;

    setSaving(true);
    try {
      const payload = {
        bill_reference: form.bill_reference.trim(),
        provider_name: form.provider_name.trim(),
        bill_date: form.bill_date,
        currency: form.currency || 'INR',
        tax_total: form.tax_total || '0',
        discount_total: form.discount_total || '0',
        grand_total: form.grand_total || '0',
        status: runAuditAfter ? 'READY' : 'DRAFT',
        items: items
          .filter((it) => it.description.trim() !== '')
          .map((it) => ({
            description: it.description.trim(),
            quantity: Number(it.quantity),
            unit_price: it.unit_price || '0',
            tax_amount: it.tax_amount || '0',
            discount_amount: it.discount_amount || '0',
            category_id: it.category_id || null,
          })),
      };

      let savedBillId = id;
      if (isEdit) {
        await api.put(`/bills/${id}`, payload);
      } else {
        const res = await api.post('/bills/manual', payload);
        savedBillId = res.data.bill._id;
      }

      if (runAuditAfter) {
        await api.post(`/bills/${savedBillId}/audit`);
      }

      navigate(`/bills/${savedBillId}`);
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to save bill.';
      const details = err.response?.data?.details;
      if (Array.isArray(details) && details.length > 0) {
        setError(`${msg}: ${details.map((d) => d.message).join(', ')}`);
      } else {
        setError(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-center">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="page-head" style={{ marginBottom: 4 }}>
        <div>
          <h1>{isEdit ? 'Edit Medical Bill' : 'New Medical Bill'}</h1>
          <p className="page-subtitle">
            {isEdit
              ? 'Verify header metadata and itemized charges before running audit rules.'
              : 'Enter invoice metadata and itemized charges in INR.'}
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
          <ArrowLeft size={14} strokeWidth={1.8} />
          <span>Back</span>
        </button>
      </div>

      {attachedFile && (
        <div className="alert alert-info" style={{ marginBottom: 0 }}>
          <Paperclip size={15} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            <strong>Attached source document:</strong> {attachedFile} — OCR extraction is disabled in this prototype; please enter or verify fields below.
          </span>
        </div>
      )}

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 0 }}>
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}

      {/* Section 1: Bill Header */}
      <section className="panel panel-pad">
        <div style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: 15, fontWeight: 600 }}>1. Invoice Metadata</h2>
          <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 2 }}>
            Provider identity, invoice reference, date, and declared invoice totals.
          </p>
        </div>

        <div className="grid-3" style={{ marginBottom: 14 }}>
          <div className="field">
            <label htmlFor="bf-ref">Bill Reference / Invoice No. *</label>
            <input
              id="bf-ref"
              className={`input ${validationErrors.bill_reference ? 'has-error' : ''}`}
              placeholder="e.g. INV-2026-0142"
              value={form.bill_reference}
              onChange={(e) => setForm({ ...form, bill_reference: e.target.value })}
            />
            {validationErrors.bill_reference && <div className="field-error">{validationErrors.bill_reference}</div>}
          </div>

          <div className="field">
            <label htmlFor="bf-provider">Hospital / Provider Name *</label>
            <input
              id="bf-provider"
              className={`input ${validationErrors.provider_name ? 'has-error' : ''}`}
              placeholder="e.g. Apollo Hospitals, Bangalore"
              value={form.provider_name}
              onChange={(e) => setForm({ ...form, provider_name: e.target.value })}
            />
            {validationErrors.provider_name && <div className="field-error">{validationErrors.provider_name}</div>}
          </div>

          <div className="field">
            <label htmlFor="bf-date">Bill Date *</label>
            <input
              id="bf-date"
              className={`input ${validationErrors.bill_date ? 'has-error' : ''}`}
              type="date"
              value={form.bill_date}
              onChange={(e) => setForm({ ...form, bill_date: e.target.value })}
            />
            {validationErrors.bill_date && <div className="field-error">{validationErrors.bill_date}</div>}
          </div>
        </div>

        <div className="grid-3">
          <div className="field">
            <label htmlFor="bf-tax">Declared Tax Total (₹)</label>
            <input
              id="bf-tax"
              className="input mono"
              type="number"
              min="0"
              step="0.01"
              value={form.tax_total}
              onChange={(e) => setForm({ ...form, tax_total: e.target.value })}
            />
          </div>

          <div className="field">
            <label htmlFor="bf-disc">Declared Discount Total (₹)</label>
            <input
              id="bf-disc"
              className="input mono"
              type="number"
              min="0"
              step="0.01"
              value={form.discount_total}
              onChange={(e) => setForm({ ...form, discount_total: e.target.value })}
            />
          </div>

          <div className="field">
            <label htmlFor="bf-grand">Declared Grand Total (₹) *</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="bf-grand"
                className={`input mono ${validationErrors.grand_total ? 'has-error' : ''}`}
                type="number"
                min="0"
                step="0.01"
                placeholder="Printed final amount"
                value={form.grand_total}
                onChange={(e) => setForm({ ...form, grand_total: e.target.value })}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                title="Copy calculated line-item total into declared grand total"
                onClick={applyCalculatedTotal}
              >
                Match calc
              </button>
            </div>
            {validationErrors.grand_total && <div className="field-error">{validationErrors.grand_total}</div>}
          </div>
        </div>
      </section>

      {/* Section 2: Line Items & Live Reconciliation */}
      <section className="panel panel-pad">
        <LineItemEditor items={items} setItems={setItems} categories={categories} />
        {validationErrors.items && (
          <div className="field-error" style={{ marginTop: 10 }}>
            {validationErrors.items}
          </div>
        )}

        <div
          style={{
            marginTop: 18,
            padding: '14px 16px',
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16,
            fontSize: 13,
          }}
        >
          <div style={{ display: 'flex', gap: 22, flexWrap: 'wrap' }}>
            <div>
              <span style={{ color: 'var(--ink-muted)' }}>Subtotal: </span>
              <span className="mono" style={{ fontWeight: 600 }}>{formatINR(totals.subtotalPaise)}</span>
            </div>
            <div>
              <span style={{ color: 'var(--ink-muted)' }}>Tax: </span>
              <span className="mono" style={{ fontWeight: 600 }}>{formatINR(totals.taxPaise)}</span>
            </div>
            <div>
              <span style={{ color: 'var(--ink-muted)' }}>Discount: </span>
              <span className="mono" style={{ fontWeight: 600 }}>-{formatINR(totals.discountPaise)}</span>
            </div>
            <div>
              <span style={{ color: 'var(--ink-muted)' }}>Calculated Total: </span>
              <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                {formatINR(totals.grandTotalPaise)}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {form.grand_total !== '' && (
              deltaPaise <= 100 ? (
                <span className="pill pill-clean">
                  <CheckCircle2 size={12} /> Totals reconcile
                </span>
              ) : (
                <span className="pill pill-flag">
                  <AlertCircle size={12} /> Diff {formatINR(deltaPaise)}
                </span>
              )
            )}
          </div>
        </div>
      </section>

      {/* Actions */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={saving}
          onClick={() => handleSave(false)}
        >
          <Save size={14} strokeWidth={1.8} />
          <span>{saving ? 'Saving...' : 'Save Draft'}</span>
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={saving}
          onClick={() => handleSave(true)}
        >
          <Play size={14} strokeWidth={2} />
          <span>{saving ? 'Running Audit...' : 'Submit & Run Audit'}</span>
        </button>
      </div>
    </div>
  );
};

export default BillForm;
