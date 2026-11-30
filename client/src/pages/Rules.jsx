import React, { useState, useEffect, useCallback } from 'react';
import { SlidersHorizontal, Tags, CheckCircle2, AlertCircle, Plus, GitBranch } from 'lucide-react';
import api from '../api/axios';
import StatusBadge from '../components/StatusBadge';
import { formatINR } from '../components/BillTable';

const Rules = () => {
  const [activeTab, setActiveTab] = useState('rules');
  const [rules, setRules] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [editingRule, setEditingRule] = useState(null);
  const [versionForm, setVersionForm] = useState({
    name: '',
    description: '',
    severity: 'HIGH',
    configJson: '{}',
  });

  const [catForm, setCatForm] = useState({
    category_code: '',
    name: '',
    description: '',
    reference_min: '',
    reference_max: '',
    unit: 'INR',
  });
  const [editingCatId, setEditingCatId] = useState(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [rulesRes, catsRes] = await Promise.all([
        api.get('/rules?all=true'),
        api.get('/categories?all=true'),
      ]);
      setRules(rulesRes.data.rules || []);
      setCategories(catsRes.data.categories || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load configuration.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const startNewVersion = (rule) => {
    setEditingRule(rule);
    setVersionForm({
      name: rule.name,
      description: rule.description,
      severity: rule.severity,
      configJson: JSON.stringify(rule.configuration || {}, null, 2),
    });
    setError('');
    setSuccess('');
  };

  const handleCreateVersion = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    let parsedConfig;
    try {
      parsedConfig = JSON.parse(versionForm.configJson);
    } catch {
      setError('Configuration must be valid JSON.');
      return;
    }

    try {
      const res = await api.post(`/rules/${editingRule.rule_id}/version`, {
        name: versionForm.name,
        description: versionForm.description,
        severity: versionForm.severity,
        configuration: parsedConfig,
      });
      setSuccess(res.data.message || 'New rule version created.');
      setEditingRule(null);
      await fetchAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create rule version.');
    }
  };

  const handleToggleRule = async (rule) => {
    setError('');
    setSuccess('');
    try {
      await api.put(`/rules/${rule._id}`, { active: !rule.active });
      setSuccess(`Rule ${rule.rule_id} v${rule.version} ${!rule.active ? 'enabled' : 'disabled'}.`);
      await fetchAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update rule status.');
    }
  };

  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (editingCatId) {
        await api.put(`/categories/${editingCatId}`, {
          name: catForm.name,
          description: catForm.description,
          reference_min: catForm.reference_min,
          reference_max: catForm.reference_max,
          unit: catForm.unit,
          active: true,
        });
        setSuccess('Reference category updated.');
      } else {
        await api.post('/categories', catForm);
        setSuccess('Reference category created.');
      }
      setEditingCatId(null);
      setCatForm({ category_code: '', name: '', description: '', reference_min: '', reference_max: '', unit: 'INR' });
      await fetchAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save reference category.');
    }
  };

  const startEditCategory = (cat) => {
    setEditingCatId(cat._id);
    setCatForm({
      category_code: cat.category_code,
      name: cat.name,
      description: cat.description || '',
      reference_min: ((cat.reference_min || 0) / 100).toFixed(2),
      reference_max: ((cat.reference_max || 0) / 100).toFixed(2),
      unit: cat.unit || 'INR',
    });
  };

  const handleDeactivateCategory = async (catId) => {
    try {
      await api.delete(`/categories/${catId}`);
      setSuccess('Category deactivated.');
      await fetchAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to deactivate category.');
    }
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
          <h1>Rules &amp; Reference Categories</h1>
          <p className="page-subtitle">
            Rule changes create a new immutable version (v1 &rarr; v2) so past audit runs remain reproducible.
          </p>
        </div>
      </div>

      {/* Editorial Underline Tabs */}
      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'rules'}
          className={`tab-btn ${activeTab === 'rules' ? 'active' : ''}`}
          onClick={() => setActiveTab('rules')}
        >
          <SlidersHorizontal size={15} strokeWidth={1.8} />
          <span>Audit Rules</span>
          <span className="mono" style={{ fontSize: 11.5, color: 'var(--ink-faint)' }}>({rules.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'categories'}
          className={`tab-btn ${activeTab === 'categories' ? 'active' : ''}`}
          onClick={() => setActiveTab('categories')}
        >
          <Tags size={15} strokeWidth={1.8} />
          <span>Reference Categories</span>
          <span className="mono" style={{ fontSize: 11.5, color: 'var(--ink-faint)' }}>({categories.length})</span>
        </button>
      </div>

      {success && (
        <div className="alert alert-success" style={{ marginBottom: 0 }}>
          <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{success}</span>
        </div>
      )}
      {error && (
        <div className="alert alert-error" style={{ marginBottom: 0 }}>
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}

      {activeTab === 'rules' && (
        <div className="stack" style={{ gap: 18 }}>
          {editingRule && (
            <section className="panel" style={{ borderColor: 'var(--accent-border)' }}>
              <div className="panel-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <GitBranch size={15} color="var(--accent)" />
                  <h2>
                    New Version for <span className="mono">{editingRule.rule_id}</span> (v{editingRule.version} &rarr; v{editingRule.version + 1})
                  </h2>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingRule(null)}>
                  Cancel
                </button>
              </div>
              <div className="panel-pad">
                <form onSubmit={handleCreateVersion} className="stack" style={{ gap: 14 }}>
                  <div className="grid-2">
                    <div className="field">
                      <label>Rule name</label>
                      <input
                        className="input"
                        value={versionForm.name}
                        onChange={(e) => setVersionForm({ ...versionForm, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="field">
                      <label>Severity</label>
                      <select
                        className="select"
                        value={versionForm.severity}
                        onChange={(e) => setVersionForm({ ...versionForm, severity: e.target.value })}
                      >
                        <option value="INFO">INFO</option>
                        <option value="WARNING">WARNING</option>
                        <option value="HIGH">HIGH</option>
                        <option value="CRITICAL">CRITICAL</option>
                      </select>
                    </div>
                  </div>
                  <div className="field">
                    <label>Description</label>
                    <input
                      className="input"
                      value={versionForm.description}
                      onChange={(e) => setVersionForm({ ...versionForm, description: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Configuration JSON (amounts in paise, e.g. 100 = ₹1.00)</label>
                    <textarea
                      className="textarea mono"
                      rows={5}
                      style={{ fontSize: 12.5 }}
                      value={versionForm.configJson}
                      onChange={(e) => setVersionForm({ ...versionForm, configJson: e.target.value })}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button type="button" className="btn btn-secondary" onClick={() => setEditingRule(null)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary">
                      Publish v{editingRule.version + 1}
                    </button>
                  </div>
                </form>
              </div>
            </section>
          )}

          <section className="panel">
            <div className="table-scroll">
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Rule</th>
                    <th>Ver.</th>
                    <th>Name &amp; Description</th>
                    <th>Type</th>
                    <th>Severity</th>
                    <th>Configuration</th>
                    <th>State</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map((r) => (
                    <tr key={r._id} style={{ opacity: r.active ? 1 : 0.6 }}>
                      <td className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                        {r.rule_id}
                      </td>
                      <td className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        v{r.version}
                      </td>
                      <td style={{ maxWidth: 300 }}>
                        <div style={{ fontWeight: 600 }}>{r.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>{r.description}</div>
                      </td>
                      <td className="mono" style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                        {r.rule_type}
                      </td>
                      <td>
                        <StatusBadge status={r.severity} />
                      </td>
                      <td>
                        <code
                          className="mono"
                          style={{
                            fontSize: 11,
                            background: 'var(--bg-subtle)',
                            border: '1px solid var(--border)',
                            padding: '3px 7px',
                            borderRadius: 5,
                            display: 'inline-block',
                            maxWidth: 230,
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {JSON.stringify(r.configuration)}
                        </code>
                      </td>
                      <td>
                        <span className={`pill ${r.active ? 'pill-clean' : 'pill-neutral'}`}>
                          <span className="pill-dot" />
                          {r.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="text-right">
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => startNewVersion(r)}>
                            New Version
                          </button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleToggleRule(r)}>
                            {r.active ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="stack" style={{ gap: 18 }}>
          <section className="panel">
            <div className="panel-head">
              <h2>{editingCatId ? 'Edit Reference Category' : 'Add Reference Category'}</h2>
              {editingCatId && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatForm({ category_code: '', name: '', description: '', reference_min: '', reference_max: '', unit: 'INR' });
                  }}
                >
                  Cancel edit
                </button>
              )}
            </div>
            <div className="panel-pad">
              <form onSubmit={handleCategorySubmit} className="stack" style={{ gap: 14 }}>
                <div className="grid-3">
                  <div className="field">
                    <label>Category code *</label>
                    <input
                      className="input mono"
                      placeholder="e.g. LAB"
                      disabled={Boolean(editingCatId)}
                      value={catForm.category_code}
                      onChange={(e) => setCatForm({ ...catForm, category_code: e.target.value.toUpperCase() })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Category name *</label>
                    <input
                      className="input"
                      placeholder="e.g. Lab Tests"
                      value={catForm.name}
                      onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Unit</label>
                    <input
                      className="input"
                      placeholder="e.g. INR/test"
                      value={catForm.unit}
                      onChange={(e) => setCatForm({ ...catForm, unit: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid-3">
                  <div className="field">
                    <label>Reference min (₹) *</label>
                    <input
                      className="input mono"
                      type="number"
                      min="0"
                      step="0.01"
                      value={catForm.reference_min}
                      onChange={(e) => setCatForm({ ...catForm, reference_min: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Reference max (₹) *</label>
                    <input
                      className="input mono"
                      type="number"
                      min="0"
                      step="0.01"
                      value={catForm.reference_max}
                      onChange={(e) => setCatForm({ ...catForm, reference_max: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Description</label>
                    <input
                      className="input"
                      placeholder="Scope of charges..."
                      value={catForm.description}
                      onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary">
                    <Plus size={14} />
                    <span>{editingCatId ? 'Update Category' : 'Add Category'}</span>
                  </button>
                </div>
              </form>
            </div>
          </section>

          <section className="panel">
            <div className="table-scroll">
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Category</th>
                    <th className="text-right">Min Bound</th>
                    <th className="text-right">Max Bound</th>
                    <th>Unit</th>
                    <th>State</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat._id} style={{ opacity: cat.active ? 1 : 0.6 }}>
                      <td className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                        {cat.category_code}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{cat.name}</div>
                        {cat.description && (
                          <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>{cat.description}</div>
                        )}
                      </td>
                      <td className="mono text-right">{formatINR(cat.reference_min)}</td>
                      <td className="mono text-right">{formatINR(cat.reference_max)}</td>
                      <td style={{ color: 'var(--ink-muted)', fontSize: 12.5 }}>{cat.unit}</td>
                      <td>
                        <span className={`pill ${cat.active ? 'pill-clean' : 'pill-neutral'}`}>
                          <span className="pill-dot" />
                          {cat.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="text-right">
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => startEditCategory(cat)}>
                            Edit
                          </button>
                          {cat.active && (
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeactivateCategory(cat._id)}>
                              Deactivate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default Rules;
