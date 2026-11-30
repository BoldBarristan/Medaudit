import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, Upload, Plus, Search, ChevronRight } from 'lucide-react';

const ROUTE_TITLES = [
  { match: /^\/dashboard/, section: 'Workspace', label: 'Overview' },
  { match: /^\/upload/, section: 'Workspace', label: 'Upload Bill' },
  { match: /^\/bills\/new/, section: 'Bills', label: 'New Bill' },
  { match: /^\/bills\/[^/]+\/edit/, section: 'Bills', label: 'Edit Bill' },
  { match: /^\/bills\/[^/]+/, section: 'Bills', label: 'Audit Detail' },
  { match: /^\/bills/, section: 'Workspace', label: 'Bills Ledger' },
  { match: /^\/reports\/[^/]+/, section: 'Reports', label: 'Printable Report' },
  { match: /^\/rules/, section: 'Governance', label: 'Rules & Categories' },
  { match: /^\/profile/, section: 'Governance', label: 'Settings' },
];

const Navbar = ({ onToggleSidebar }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [quickQuery, setQuickQuery] = useState('');

  const crumb = ROUTE_TITLES.find((r) => r.match.test(location.pathname)) || {
    section: 'MedAudit',
    label: 'Workspace',
  };

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const q = quickQuery.trim();
    if (q) {
      navigate(`/bills?reference=${encodeURIComponent(q)}`);
      setQuickQuery('');
    }
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
        >
          <Menu size={20} strokeWidth={1.8} />
        </button>

        <nav className="breadcrumb" aria-label="Breadcrumb">
          <span>{crumb.section}</span>
          <ChevronRight size={13} strokeWidth={1.8} color="var(--ink-faint)" />
          <span className="breadcrumb-current">{crumb.label}</span>
        </nav>
      </div>

      <div className="topbar-right">
        <form onSubmit={handleQuickSearch} style={{ position: 'relative', display: 'flex', alignItems: 'center' }} className="topbar-nav">
          <Search
            size={13}
            strokeWidth={1.9}
            color="var(--ink-faint)"
            style={{ position: 'absolute', left: 10, pointerEvents: 'none' }}
          />
          <input
            className="input"
            style={{ width: 200, padding: '5px 10px 5px 28px', fontSize: 12.5, background: 'var(--bg-surface)' }}
            placeholder="Jump to bill ref..."
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            aria-label="Search bill by reference"
          />
        </form>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => navigate('/bills/new')}
        >
          <Plus size={14} strokeWidth={2} />
          <span>Manual Entry</span>
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => navigate('/upload')}
        >
          <Upload size={14} strokeWidth={2} />
          <span>Upload Bill</span>
        </button>
      </div>
    </header>
  );
};

export default Navbar;
