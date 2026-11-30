import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import StatusBadge from './StatusBadge';

const OutcomeIcon = ({ outcome }) => {
  if (outcome === 'PASS') {
    return <CheckCircle2 size={16} strokeWidth={1.8} color="var(--status-clean-ink)" style={{ flexShrink: 0, marginTop: 2 }} />;
  }
  if (outcome === 'FLAG') {
    return <XCircle size={16} strokeWidth={1.8} color="var(--status-flag-ink)" style={{ flexShrink: 0, marginTop: 2 }} />;
  }
  return <AlertTriangle size={16} strokeWidth={1.8} color="var(--status-review-ink)" style={{ flexShrink: 0, marginTop: 2 }} />;
};

const summarizeValue = (val) => {
  if (val === null || val === undefined) return null;
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  if (val.declared_formatted && val.calculated_formatted) {
    return `Declared ${val.declared_formatted} vs Calc ${val.calculated_formatted}`;
  }
  if (val.formatted_price) return `${val.formatted_price} (${val.category_code || ''})`;
  if (val.formatted_range) return val.formatted_range;
  if (val.quantity !== undefined) return `Qty: ${val.quantity}`;
  if (val.condition) return val.condition;
  if (val.tolerance_formatted) return `Tolerance ±${val.tolerance_formatted}`;
  if (Array.isArray(val.missing_fields)) return val.missing_fields.join(', ');
  return null;
};

const FlagList = ({ results }) => {
  if (!results || results.length === 0) {
    return (
      <div className="empty-box" style={{ padding: '28px 16px' }}>
        <p style={{ fontSize: 13 }}>No rule outcomes recorded for this run.</p>
      </div>
    );
  }

  const order = { FLAG: 0, REVIEW: 1, WARNING: 2, PASS: 3 };
  const sorted = [...results].sort((a, b) => (order[a.outcome] ?? 9) - (order[b.outcome] ?? 9));

  return (
    <div className="finding-list">
      {sorted.map((r, i) => {
        const isException = r.outcome !== 'PASS';
        const rowCls =
          r.outcome === 'FLAG'
            ? 'is-flag'
            : r.outcome === 'REVIEW' || r.outcome === 'WARNING'
            ? 'is-review'
            : '';

        const obsSummary = isException ? summarizeValue(r.observed_value) : null;
        const expSummary = isException ? summarizeValue(r.expected_value) : null;

        return (
          <div key={r._id || i} className={`finding-row ${rowCls}`}>
            <OutcomeIcon outcome={r.outcome} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="mono" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink-primary)' }}>
                    {r.rule_id}
                  </span>
                  <span className="mono" style={{ fontSize: 11, color: 'var(--ink-faint)' }}>
                    v{r.rule_version}
                  </span>
                </div>
                <StatusBadge status={r.outcome} />
              </div>
              <p style={{ fontSize: 13, color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                {r.message}
              </p>
              {(obsSummary || expSummary) && (
                <div className="finding-kv">
                  {obsSummary && <span className="kv-chip">Observed: {obsSummary}</span>}
                  {expSummary && <span className="kv-chip">Expected: {expSummary}</span>}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default FlagList;
