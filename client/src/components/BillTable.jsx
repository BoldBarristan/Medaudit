import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, ReceiptText } from 'lucide-react';
import StatusBadge from './StatusBadge';

const formatINR = (paise) => {
  const rupees = (paise || 0) / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(rupees);
};

const shortBillId = (id) => {
  if (!id) return '-';
  return `MB-${String(id).slice(-4).toUpperCase()}`;
};

const BillTable = ({ bills, showOwner = false, compact = false }) => {
  const navigate = useNavigate();

  if (!bills || bills.length === 0) {
    return (
      <div className="empty-box">
        <ReceiptText size={28} strokeWidth={1.4} color="var(--ink-faint)" />
        <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink-secondary)' }}>
          No bills found
        </div>
        <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
          Upload a medical bill or adjust your active filters to see matching records.
        </div>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="table-scroll">
        <table className="ledger-table">
          <thead>
            <tr>
              <th>Bill &amp; Provider</th>
              <th className="text-right">Amount</th>
              <th>Status</th>
              <th className="text-right">Date</th>
            </tr>
          </thead>
          <tbody>
            {bills.map((bill) => (
              <tr
                key={bill._id}
                className="clickable"
                onClick={() => navigate(`/bills/${bill._id}`)}
              >
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>
                      {bill.bill_reference}
                    </span>
                    <span className="mono" style={{ fontSize: 11, color: 'var(--ink-faint)' }}>
                      {shortBillId(bill._id)}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 1 }}>
                    {bill.provider_name}
                    {showOwner && bill.owner_id?.name ? ` · ${bill.owner_id.name}` : ''}
                  </div>
                </td>
                <td className="mono text-right" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                  {formatINR(bill.grand_total)}
                </td>
                <td>
                  <StatusBadge status={bill.status} />
                </td>
                <td className="num text-right" style={{ color: 'var(--ink-muted)', fontSize: 12.5, whiteSpace: 'nowrap' }}>
                  {bill.bill_date
                    ? new Date(bill.bill_date).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                      })
                    : '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className="ledger-table">
        <thead>
          <tr>
            <th>Bill ID</th>
            <th>Reference</th>
            <th>Provider</th>
            {showOwner && <th>Owner</th>}
            <th className="text-right">Amount</th>
            <th>Status</th>
            <th>Date</th>
            <th className="text-right">Report</th>
          </tr>
        </thead>
        <tbody>
          {bills.map((bill) => (
            <tr
              key={bill._id}
              className="clickable"
              onClick={() => navigate(`/bills/${bill._id}`)}
            >
              <td className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                {shortBillId(bill._id)}
              </td>
              <td style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>
                {bill.bill_reference}
              </td>
              <td style={{ color: 'var(--ink-secondary)' }}>
                {bill.provider_name}
              </td>
              {showOwner && (
                <td style={{ color: 'var(--ink-muted)', fontSize: 13 }}>
                  {bill.owner_id?.name || '-'}
                </td>
              )}
              <td className="mono text-right" style={{ fontWeight: 600 }}>
                {formatINR(bill.grand_total)}
              </td>
              <td>
                <StatusBadge status={bill.status} />
              </td>
              <td className="num" style={{ color: 'var(--ink-muted)', fontSize: 12.5, whiteSpace: 'nowrap' }}>
                {bill.bill_date
                  ? new Date(bill.bill_date).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })
                  : '-'}
              </td>
              <td className="text-right" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => navigate(`/reports/${bill._id}`)}
                  title="Open printable audit report"
                >
                  <FileText size={14} strokeWidth={1.75} />
                  <span>Report</span>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export { formatINR, shortBillId };
export default BillTable;
