import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Upload,
  FilePlus2,
  ReceiptText,
  FileSpreadsheet,
  SlidersHorizontal,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const BrandMark = () => (
  <span className="brand-mark" aria-hidden="true">
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
      <rect x="6.25" y="1.5" width="3.5" height="13" rx="1" fill="currentColor" />
      <rect x="1.5" y="6.25" width="13" height="3.5" rx="1" fill="currentColor" />
    </svg>
  </span>
);

const getInitials = (name) => {
  if (!name) return 'U';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
};

const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const workspaceItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/upload', label: 'Upload Bill', icon: Upload },
    { to: '/bills/new', label: 'Manual Entry', icon: FilePlus2 },
    { to: '/bills', label: 'My Bills', icon: ReceiptText, end: true },
    { to: '/bills?view=reports', label: 'Audit Reports', icon: FileSpreadsheet },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <Link to="/dashboard" className="brand-link" onClick={onClose}>
            <BrandMark />
            <span>MedAudit</span>
          </Link>
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} strokeWidth={1.8} />
          </button>
        </div>

        <div className="sidebar-nav">
          <div>
            <div className="nav-section-label">Workspace</div>
            <div className="nav-list">
              {workspaceItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={16} strokeWidth={1.75} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>

          <div>
            <div className="nav-section-label">Governance</div>
            <div className="nav-list">
              {user?.role === 'ADMIN' && (
                <NavLink
                  to="/rules"
                  onClick={onClose}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                >
                  <SlidersHorizontal size={16} strokeWidth={1.75} />
                  <span>Rules &amp; Categories</span>
                </NavLink>
              )}
              <NavLink
                to="/profile"
                onClick={onClose}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <Settings size={16} strokeWidth={1.75} />
                <span>Settings</span>
              </NavLink>
            </div>
          </div>
        </div>

        <div className="sidebar-footer">
          <Link to="/profile" className="user-chip" onClick={onClose}>
            <span className="user-avatar">{getInitials(user?.name)}</span>
            <div className="user-meta">
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role}</div>
            </div>
          </Link>
          <button
            type="button"
            className="icon-btn"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={16} strokeWidth={1.75} />
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
