import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  RotateCcw,
  Upload,
  Plus,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  AlertCircle,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import BillTable from '../components/BillTable';

const STATUS_SEGMENTS = [
  { value: '', label: 'All' },
  { value: 'FLAGGED', label: 'Flagged' },
  { value: 'REVIEW', label: 'Review' },
  { value: 'AUDITED', label: 'Clean' },
  { value: 'DRAFT', label: 'Draft' },
];

const MyBills = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [bills, setBills] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const [filters, setFilters] = useState({
    reference: searchParams.get('reference') || '',
    provider: '',
    status: searchParams.get('status') || '',
    date_from: '',
    date_to: '',
    min_amount: '',
    max_amount: '',
  });

  const fetchBills = useCallback(
    async (targetPage = 1, activeFilters = filters) => {
      setLoading(true);
      setError('');
      try {
        const params = { page: targetPage, limit: 10 };
        Object.entries(activeFilters).forEach(([key, val]) => {
          if (val !== '' && val !== null && val !== undefined) {
            params[key] = val;
          }
        });
        const res = await api.get('/bills', { params });
        setBills(res.data.bills || []);
        setTotal(res.data.total || 0);
        setPage(res.data.page || 1);
        setTotalPages(res.data.totalPages || 1);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load bills.');
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    const statusParam = searchParams.get('status') || '';
    const refParam = searchParams.get('reference') || '';
    const updated = { ...filters, status: statusParam, reference: refParam };
    setFilters(updated);
    fetchBills(1, updated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleSegmentClick = (statusVal) => {
    const updated = { ...filters, status: statusVal };
    setFilters(updated);
    fetchBills(1, updated);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchBills(1, filters);
  };

  const handleReset = () => {
    const empty = {
      reference: '',
      provider: '',
      status: '',
      date_from: '',
      date_to: '',
      min_amount: '',
      max_amount: '',
    };
    setFilters(empty);
    fetchBills(1, empty);
  };

  const advancedCount = [filters.date_from, filters.date_to, filters.min_amount, filters.max_amount].filter(Boolean).length;
  const hasAnyFilter = Boolean(filters.reference || filters.provider || filters.status || advancedCount > 0);
  const isReportsView = searchParams.get('view') === 'reports';

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 4 }}>
        <div>
          <h1>
            {isReportsView
              ? 'Audit Reports'
              : user?.role === 'USER'
              ? 'My Bills'
              : 'All Medical Bills'}
          </h1>
          <p className="page-subtitle">
            Showing {bills.length} of {total} authorized records. Click any bill to inspect findings or open its printable report.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/bills/new')}>
            <Plus size={14} /> Manual Entry
          </button>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/upload')}>
            <Upload size={14} /> Upload Bill
          </button>
        </div>
      </div>

      {/* Toolbar: Segmented Status Pills + Search + Collapsible Advanced Filters */}
      <section className="panel panel-pad" style={{ padding: '14px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div className="segmented" role="tablist" aria-label="Filter by bill status">
            {STATUS_SEGMENTS.map((seg) => (
              <button
                key={seg.value || 'all'}
                type="button"
                role="tab"
                aria-selected={filters.status === seg.value}
                className={`seg-btn ${filters.status === seg.value ? 'active' : ''}`}
                onClick={() => handleSegmentClick(seg.value)}
              >
                {seg.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearch} style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', flex: 1, justifyContent: 'flex-end' }}>
            <input
              className="input"
              style={{ width: 170, padding: '6px 10px', fontSize: 13 }}
              placeholder="Reference..."
              value={filters.reference}
              onChange={(e) => setFilters({ ...filters, reference: e.target.value })}
            />
            <input
              className="input"
              style={{ width: 180, padding: '6px 10px', fontSize: 13 }}
              placeholder="Provider..."
              value={filters.provider}
              onChange={(e) => setFilters({ ...filters, provider: e.target.value })}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowMoreFilters((v) => !v)}
            >
              <SlidersHorizontal size={13} />
              <span>Date &amp; Amount{advancedCount > 0 ? ` (${advancedCount})` : ''}</span>
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              <Search size={13} /> Search
            </button>
            {hasAnyFilter && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleReset} title="Reset all filters">
                <RotateCcw size={13} />
              </button>
            )}
          </form>
        </div>

        {showMoreFilters && (
          <form
            onSubmit={handleSearch}
            className="filter-grid"
            style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}
          >
            <div className="field">
              <label htmlFor="f-from">Date from</label>
              <input
                id="f-from"
                className="input"
                type="date"
                value={filters.date_from}
                onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="f-to">Date to</label>
              <input
                id="f-to"
                className="input"
                type="date"
                value={filters.date_to}
                onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="f-min">Min Amount (₹)</label>
              <input
                id="f-min"
                className="input mono"
                type="number"
                min="0"
                placeholder="0"
                value={filters.min_amount}
                onChange={(e) => setFilters({ ...filters, min_amount: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="f-max">Max Amount (₹)</label>
              <input
                id="f-max"
                className="input mono"
                type="number"
                min="0"
                placeholder="Any"
                value={filters.max_amount}
                onChange={(e) => setFilters({ ...filters, max_amount: e.target.value })}
              />
            </div>
          </form>
        )}
      </section>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 0 }}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Results Ledger */}
      <section className="panel">
        {loading ? (
          <div className="loading-center">
            <div className="spinner" />
          </div>
        ) : (
          <>
            <BillTable bills={bills} showOwner={user?.role !== 'USER'} />

            {totalPages > 1 && (
              <div
                style={{
                  padding: '12px 18px',
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  Page {page} of {totalPages}
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page <= 1}
                    onClick={() => fetchBills(page - 1)}
                  >
                    <ChevronLeft size={14} /> Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page >= totalPages}
                    onClick={() => fetchBills(page + 1)}
                  >
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};

export default MyBills;
