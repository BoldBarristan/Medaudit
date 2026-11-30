import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatINR } from './BillTable';

const LineItemEditor = ({ items, setItems, categories = [] }) => {
  const addItem = () => {
    setItems([
      ...items,
      { description: '', quantity: 1, unit_price: '', category_id: '', tax_amount: '0', discount_amount: '0' },
    ]);
  };

  const removeItem = (idx) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const updateItem = (idx, field, value) => {
    const updated = [...items];
    updated[idx] = { ...updated[idx], [field]: value };
    setItems(updated);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div>
          <h2 style={{ fontSize: 15, fontWeight: 600 }}>2. Itemized Charges</h2>
          <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 2 }}>
            Enter each billed service or consumable. Totals recalculate in integer paise.
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}>
          <Plus size={14} strokeWidth={2} />
          <span>Add Line Item</span>
        </button>
      </div>

      {items.length === 0 ? (
        <div className="empty-box" style={{ border: '1px dashed var(--border-strong)', borderRadius: 8, padding: 28 }}>
          <p style={{ fontSize: 13 }}>No line items yet. Add at least one charge row to audit this bill.</p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={addItem} style={{ marginTop: 6 }}>
            <Plus size={14} /> Add First Item
          </button>
        </div>
      ) : (
        <div className="table-scroll" style={{ border: '1px solid var(--border)', borderRadius: 8 }}>
          <table className="ledger-table">
            <thead>
              <tr>
                <th style={{ minWidth: 210 }}>Description *</th>
                <th style={{ width: 82 }}>Qty *</th>
                <th style={{ width: 124 }}>Unit Price (₹) *</th>
                <th style={{ width: 105 }}>Tax (₹)</th>
                <th style={{ width: 110 }}>Discount (₹)</th>
                <th style={{ minWidth: 155 }}>Category</th>
                <th className="text-right" style={{ width: 118 }}>Line Total</th>
                <th style={{ width: 44 }} />
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => {
                const qty = Number(item.quantity) || 0;
                const pricePaise = Math.round((Number(item.unit_price) || 0) * 100);
                const taxPaise = Math.round((Number(item.tax_amount) || 0) * 100);
                const discPaise = Math.round((Number(item.discount_amount) || 0) * 100);
                const rowPaise = Math.round(qty * pricePaise) + taxPaise - discPaise;

                return (
                  <tr key={idx}>
                    <td style={{ padding: '8px 10px' }}>
                      <input
                        className="input"
                        placeholder="e.g. Specialist Consultation"
                        value={item.description}
                        onChange={(e) => updateItem(idx, 'description', e.target.value)}
                      />
                    </td>
                    <td style={{ padding: '8px 8px' }}>
                      <input
                        className="input mono"
                        type="number"
                        step="1"
                        value={item.quantity}
                        onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                      />
                    </td>
                    <td style={{ padding: '8px 8px' }}>
                      <input
                        className="input mono"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={item.unit_price}
                        onChange={(e) => updateItem(idx, 'unit_price', e.target.value)}
                      />
                    </td>
                    <td style={{ padding: '8px 8px' }}>
                      <input
                        className="input mono"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={item.tax_amount}
                        onChange={(e) => updateItem(idx, 'tax_amount', e.target.value)}
                      />
                    </td>
                    <td style={{ padding: '8px 8px' }}>
                      <input
                        className="input mono"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={item.discount_amount}
                        onChange={(e) => updateItem(idx, 'discount_amount', e.target.value)}
                      />
                    </td>
                    <td style={{ padding: '8px 8px' }}>
                      <select
                        className="select"
                        value={item.category_id}
                        onChange={(e) => updateItem(idx, 'category_id', e.target.value)}
                      >
                        <option value="">Uncategorized</option>
                        {categories.map((cat) => (
                          <option key={cat._id} value={cat._id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="mono text-right" style={{ fontWeight: 600, fontSize: 13 }}>
                      {formatINR(rowPaise)}
                    </td>
                    <td style={{ padding: '8px 8px', textAlign: 'center' }}>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => removeItem(idx)}
                        title="Remove line item"
                        aria-label="Remove line item"
                      >
                        <Trash2 size={15} strokeWidth={1.75} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default LineItemEditor;
