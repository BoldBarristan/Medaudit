import React from 'react';
import { ArrowUpRight } from 'lucide-react';

const StatCard = ({ label, value, dotColor = 'var(--accent)', hint, onClick }) => {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className={`kpi-cell ${onClick ? 'is-clickable' : ''}`}
      onClick={onClick}
    >
      <div className="kpi-label">
        <span className="kpi-dot" style={{ background: dotColor }} aria-hidden="true" />
        <span>{label}</span>
        {onClick && <ArrowUpRight size={13} strokeWidth={2} className="kpi-arrow" aria-hidden="true" />}
      </div>
      <div className="kpi-value">{value}</div>
      {hint && <div className="kpi-hint">{hint}</div>}
    </Tag>
  );
};

export default StatCard;
