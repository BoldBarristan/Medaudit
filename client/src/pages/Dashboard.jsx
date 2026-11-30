import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Chart as ChartJS, ArcElement, Tooltip } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { UploadCloud, ArrowUpRight, AlertCircle } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import BillTable from '../components/BillTable';

ChartJS.register(ArcElement, Tooltip);

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dragover, setDragover] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/dashboard/summary');
        setData(res.data);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load dashboard summary.');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  const handleQuickUpload = async (file) => {
    if (!file) return;
    const validTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      setUploadError('Unsupported file format. Upload a PDF, JPG, or PNG file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('File exceeds the 5 MB upload limit.');
      return;
    }
    setUploadError('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/bills', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      navigate(`/bills/${res.data.bill._id}/edit`);
    } catch (err) {
      setUploadError(err.response?.data?.error || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-center">
        <div className="spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error">
        <AlertCircle size={16} />
        <span>{error}</span>
      </div>
    );
  }

  const summary = data?.summary || {};
  const cleanCount = summary.clean || 0;
  const flaggedCount = summary.flagged || 0;
  const reviewCount = summary.review || 0;
  const auditedTotal = cleanCount + flaggedCount + reviewCount;
  const draftReady = (summary.draft || 0) + (summary.ready || 0);

  const chartData = {
    labels: ['Clean', 'Flagged', 'Review'],
    datasets: [
      {
        data: [cleanCount, flaggedCount, reviewCount],
        backgroundColor: ['#0f6e4a', '#b42318', '#c2781a'],
        borderWidth: 2,
        borderColor: '#ffffff',
        hoverOffset: 3,
      },
    ],
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Overview</h1>
          <p className="page-subtitle">
            {user?.role === 'USER'
              ? `Signed in as ${user?.name} — your medical bill audit ledger`
              : `Signed in as ${user?.name} (${user?.role}) — system-wide audit queue`}
          </p>
        </div>
      </div>

      {/* Unified Architectural KPI Strip (Clickable quick filters) */}
      <section className="kpi-strip" aria-label="Audit metrics">
        <StatCard
          label="Bills Audited"
          value={auditedTotal}
          dotColor="var(--accent)"
          hint={`${summary.total || 0} total bills on record`}
          onClick={() => navigate('/bills')}
        />
        <StatCard
          label="Flagged"
          value={flaggedCount}
          dotColor="var(--status-flag-ink)"
          hint={auditedTotal ? `${Math.round((flaggedCount / auditedTotal) * 100)}% of audited` : 'No runs yet'}
          onClick={() => navigate('/bills?status=FLAGGED')}
        />
        <StatCard
          label="Clean"
          value={cleanCount}
          dotColor="var(--status-clean-ink)"
          hint="Passed all active rules"
          onClick={() => navigate('/bills?status=AUDITED')}
        />
        <StatCard
          label="Requires Review"
          value={reviewCount}
          dotColor="var(--status-review-ink)"
          hint={draftReady > 0 ? `${draftReady} draft / pending` : 'All submitted audited'}
          onClick={() => navigate('/bills?status=REVIEW')}
        />
      </section>

      {/* Asymmetric Primary Workspace */}
      <div className="dashboard-grid">
        {/* Left: Recent Bills Ledger (Compact zero-scroll view) */}
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Recent Bills</h2>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/bills')}
            >
              <span>View all bills</span>
              <ArrowUpRight size={14} strokeWidth={1.8} />
            </button>
          </div>
          <BillTable bills={data?.recentBills || []} showOwner={user?.role !== 'USER'} compact />
        </section>

        {/* Right: Audit Breakdown + Inline Upload */}
        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2>Recent Audit Summary</h2>
              <span className="panel-head-meta mono">{auditedTotal} runs</span>
            </div>
            <div className="panel-pad">
              {auditedTotal > 0 ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
                  <div style={{ position: 'relative', width: 148, height: 148, flexShrink: 0 }}>
                    <Doughnut
                      data={chartData}
                      options={{
                        cutout: '74%',
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } },
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        pointerEvents: 'none',
                      }}
                    >
                      <span className="mono" style={{ fontSize: 22, fontWeight: 700, lineHeight: 1 }}>
                        {auditedTotal}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 3 }}>
                        Audited
                      </span>
                    </div>
                  </div>

                  <div style={{ flex: 1, minWidth: 130, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {[
                      { label: 'Clean', count: cleanCount, color: '#0f6e4a' },
                      { label: 'Flagged', count: flaggedCount, color: '#b42318' },
                      { label: 'Review', count: reviewCount, color: '#c2781a' },
                      { label: 'Draft / Ready', count: draftReady, color: '#8a918e' },
                    ].map((row) => (
                      <div
                        key={row.label}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          fontSize: 13,
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--ink-secondary)' }}>
                          <span className="kpi-dot" style={{ background: row.color }} />
                          {row.label}
                        </span>
                        <span className="mono" style={{ fontWeight: 600 }}>
                          {row.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="empty-box" style={{ padding: '20px 10px' }}>
                  <p style={{ fontSize: 13 }}>No completed audit runs yet.</p>
                </div>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Upload New Bill</h2>
              <span className="panel-head-meta">PDF, JPG, PNG &middot; 5 MB</span>
            </div>
            <div className="panel-pad">
              {uploadError && (
                <div className="alert alert-error" style={{ marginBottom: 12 }}>
                  <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>{uploadError}</span>
                </div>
              )}
              <div
                className={`dropzone ${dragover ? 'is-dragging' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragover(true);
                }}
                onDragLeave={() => setDragover(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragover(false);
                  if (e.dataTransfer.files.length > 0) handleQuickUpload(e.dataTransfer.files[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadCloud size={26} strokeWidth={1.5} color="var(--accent)" style={{ marginBottom: 8 }} />
                <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink-primary)' }}>
                  {uploading ? 'Uploading document...' : 'Drop a bill document here'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 3 }}>
                  or click to choose a file from your computer
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ marginTop: 12 }}
                  disabled={uploading}
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                >
                  Choose File
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  style={{ display: 'none' }}
                  onChange={(e) => handleQuickUpload(e.target.files[0])}
                />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
