import React from 'react';
import { Navigate } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-center">
        <div className="spinner" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="panel panel-pad" style={{ margin: '48px auto', maxWidth: 460, textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', padding: 12, borderRadius: '50%', background: 'var(--status-flag-bg)', color: 'var(--status-flag-ink)', marginBottom: 12 }}>
          <ShieldOff size={22} strokeWidth={1.8} />
        </div>
        <h2 style={{ fontSize: 18, marginBottom: 6 }}>Access Restricted</h2>
        <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>
          Your account does not have permission to view this section.
        </p>
        <p className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 10 }}>
          Required: {roles.join(', ')} &middot; Current: {user.role}
        </p>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
