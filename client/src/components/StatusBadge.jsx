import React from 'react';

const STATUS_MAP = {
  DRAFT: { cls: 'pill-neutral', label: 'Draft' },
  READY: { cls: 'pill-info', label: 'Ready' },
  AUDITED: { cls: 'pill-clean', label: 'Clean' },
  CLEAN: { cls: 'pill-clean', label: 'Clean' },
  FLAGGED: { cls: 'pill-flag', label: 'Flagged' },
  REVIEW: { cls: 'pill-review', label: 'Review' },
  FAILED: { cls: 'pill-flag', label: 'Failed' },
  PASS: { cls: 'pill-clean', label: 'Pass' },
  FLAG: { cls: 'pill-flag', label: 'Flag' },
  WARNING: { cls: 'pill-review', label: 'Warning' },
  INFO: { cls: 'pill-info', label: 'Info' },
  HIGH: { cls: 'pill-flag', label: 'High' },
  CRITICAL: { cls: 'pill-flag', label: 'Critical' },
  COMMENT: { cls: 'pill-info', label: 'Comment' },
  RESOLVE: { cls: 'pill-clean', label: 'Resolved' },
  ESCALATE: { cls: 'pill-flag', label: 'Escalated' },
  ACTIVE: { cls: 'pill-clean', label: 'Active' },
  USER: { cls: 'pill-info', label: 'User' },
  REVIEWER: { cls: 'pill-review', label: 'Reviewer' },
  ADMIN: { cls: 'pill-flag', label: 'Admin' },
};

const StatusBadge = ({ status }) => {
  const cfg = STATUS_MAP[status] || { cls: 'pill-neutral', label: status || 'Unknown' };
  return (
    <span className={`pill ${cfg.cls}`}>
      <span className="pill-dot" aria-hidden="true" />
      {cfg.label}
    </span>
  );
};

export default StatusBadge;
