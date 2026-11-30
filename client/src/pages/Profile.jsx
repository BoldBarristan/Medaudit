import React from 'react';
import { LogOut, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const ROLE_PERMISSIONS = {
  USER: [
    'Upload PDF, JPG, or PNG medical bills and enter itemized charges',
    'Edit and delete own bills before or after audit execution',
    'Run and re-run configurable rule-based audits on own bills',
    'Inspect audit history, highlighted line items, and printable reports',
    'Add comments to own bills (resolution and escalation require Reviewer role)',
  ],
  REVIEWER: [
    'Inspect all bills across users, including Flagged and Review queues',
    'Open attached source documents and re-run audits',
    'Post reviewer notes with COMMENT, RESOLVE, or ESCALATE actions',
    'Generate printable HTML/PDF audit reports for reviewed cases',
  ],
  ADMIN: [
    'Full access to all bills, audit runs, reviewer notes, and reports',
    'Create new immutable versions of Audit Rules (AR-001 through AR-006)',
    'Enable or disable rules and adjust thresholds without altering history',
    'Create, update, and deactivate INR Reference Categories',
  ],
};

const Profile = () => {
  const { user, logout } = useAuth();
  const perms = ROLE_PERMISSIONS[user?.role] || [];

  return (
    <div style={{ maxWidth: 920 }}>
      <div className="page-head">
        <div>
          <h1>Account &amp; Settings</h1>
          <p className="page-subtitle">Your session identity and server-enforced role permissions.</p>
        </div>
        <button type="button" className="btn btn-danger" onClick={logout}>
          <LogOut size={14} /> Sign Out
        </button>
      </div>

      <div className="grid-2">
        <section className="panel">
          <div className="panel-head">
            <h2>Account Details</h2>
            <StatusBadge status={user?.status || 'ACTIVE'} />
          </div>
          <div className="panel-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--ink-muted)', fontSize: 13 }}>Full name</span>
              <span style={{ fontWeight: 600 }}>{user?.name}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--ink-muted)', fontSize: 13 }}>Email</span>
              <span className="mono" style={{ fontSize: 13 }}>{user?.email}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 10, borderBottom: '1px solid var(--border)', alignItems: 'center' }}>
              <span style={{ color: 'var(--ink-muted)', fontSize: 13 }}>Role</span>
              <StatusBadge status={user?.role} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--ink-muted)', fontSize: 13 }}>User ID</span>
              <code className="mono" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                {user?.user_id}
              </code>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Permissions ({user?.role})</h2>
          </div>
          <div className="panel-pad">
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 11 }}>
              {perms.map((p, idx) => (
                <li key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13.5, color: 'var(--ink-secondary)' }}>
                  <Check size={15} strokeWidth={2.2} color="var(--accent)" style={{ flexShrink: 0, marginTop: 3 }} />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Profile;
