import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Printer, AlertCircle } from 'lucide-react';
import api from '../api/axios';

const AuditReport = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [htmlContent, setHtmlContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const iframeRef = useRef(null);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const res = await api.get(`/reports/bills/${id}`, { responseType: 'text' });
        setHtmlContent(res.data);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to generate audit report.');
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [id]);

  const handlePrint = () => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.focus();
      iframeRef.current.contentWindow.print();
    }
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MedAudit_Report_${id}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="loading-center">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1>Printable Audit Report</h1>
          <p className="page-subtitle">
            Formatted summary containing bill metadata, line items, rule outcomes, review notes, and disclaimer.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={() => navigate(`/bills/${id}`)}>
            <ArrowLeft size={14} /> Back to Bill
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleDownloadHtml} disabled={!htmlContent}>
            <Download size={14} /> Download HTML
          </button>
          <button type="button" className="btn btn-primary" onClick={handlePrint} disabled={!htmlContent}>
            <Printer size={14} /> Print / Save PDF
          </button>
        </div>
      </div>

      {error ? (
        <div className="alert alert-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      ) : (
        <div className="panel" style={{ overflow: 'hidden' }}>
          <iframe
            ref={iframeRef}
            title="MedAudit Printable Report"
            srcDoc={htmlContent}
            style={{ width: '100%', height: '78vh', border: 'none', display: 'block', background: '#ffffff' }}
          />
        </div>
      )}
    </div>
  );
};

export default AuditReport;
