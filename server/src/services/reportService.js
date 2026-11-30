const Bill = require('../models/Bill');
const BillLineItem = require('../models/BillLineItem');
const AuditRun = require('../models/AuditRun');
const AuditResult = require('../models/AuditResult');
const ReviewNote = require('../models/ReviewNote');
const { formatINR } = require('../services/auditEngine/money');

const DISCLAIMER = 'Flagged means an exception under configured rules, not a legal, clinical, or fraud determination.';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// GET /api/reports/bills/:id - Printable HTML audit report
exports.getBillReport = async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id).populate('owner_id', 'name email');
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found', details: null });
    }

    if (req.user.role === 'USER') {
      const ownerId = bill.owner_id?._id ? bill.owner_id._id.toString() : bill.owner_id?.toString();
      if (ownerId !== req.user._id.toString()) {
        return res.status(403).json({ error: 'Forbidden', details: null });
      }
    }

    const items = await BillLineItem.find({ bill_id: bill._id }).populate('category_id');
    const latestRun = await AuditRun.findOne({ bill_id: bill._id })
      .sort({ started_at: -1 })
      .populate('executed_by', 'name email');

    let results = [];
    if (latestRun) {
      results = await AuditResult.find({ audit_run_id: latestRun._id });
    }

    const notes = await ReviewNote.find({ bill_id: bill._id })
      .populate('author_id', 'name role')
      .sort({ created_at: 1 });

    const badgeStyle = {
      AUDITED: 'color:#0f6e4a;background:#ebf7f2;border-color:#bfe8d7;',
      CLEAN: 'color:#0f6e4a;background:#ebf7f2;border-color:#bfe8d7;',
      PASS: 'color:#0f6e4a;background:#ebf7f2;border-color:#bfe8d7;',
      FLAGGED: 'color:#b42318;background:#fef2f1;border-color:#f8cbc7;',
      FLAG: 'color:#b42318;background:#fef2f1;border-color:#f8cbc7;',
      REVIEW: 'color:#945610;background:#fdf6ea;border-color:#f2d8a7;',
      WARNING: 'color:#945610;background:#fdf6ea;border-color:#f2d8a7;',
      DRAFT: 'color:#525856;background:#f2f2ef;border-color:#dfdfd9;',
      READY: 'color:#0f5c53;background:#ebf5f3;border-color:#c1dfd9;',
    };

    const billDate = bill.bill_date
      ? new Date(bill.bill_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
      : 'N/A';
    const runDate = latestRun ? new Date(latestRun.started_at).toLocaleString('en-IN') : 'N/A';

    const itemsHtml = items
      .map(
        (item, i) => `
      <tr>
        <td class="mono muted">${i + 1}</td>
        <td>${escapeHtml(item.description)}</td>
        <td class="muted">${escapeHtml(item.category_id ? item.category_id.name : 'Uncategorized')}</td>
        <td class="mono right">${item.quantity}</td>
        <td class="mono right">${formatINR(item.unit_price)}</td>
        <td class="mono right muted">${formatINR(item.tax_amount || 0)}</td>
        <td class="mono right muted">${formatINR(item.discount_amount || 0)}</td>
        <td class="mono right"><strong>${formatINR(item.line_total)}</strong></td>
      </tr>`
      )
      .join('');

    const resultsHtml = results
      .map((r) => {
        const rowClass = r.outcome === 'FLAG' ? 'row-flag' : r.outcome === 'REVIEW' || r.outcome === 'WARNING' ? 'row-review' : '';
        return `
      <tr class="${rowClass}">
        <td><span class="pill" style="${badgeStyle[r.outcome] || badgeStyle.DRAFT}">${escapeHtml(r.outcome)}</span></td>
        <td class="mono"><strong>${escapeHtml(r.rule_id)}</strong> <span class="muted">v${r.rule_version}</span></td>
        <td>${escapeHtml(r.message)}</td>
      </tr>`;
      })
      .join('');

    const notesHtml = notes
      .map(
        (n) => `
      <tr>
        <td><strong>${escapeHtml(n.author_id ? n.author_id.name : 'System')}</strong> <span class="muted">(${escapeHtml(n.author_id ? n.author_id.role : '')})</span></td>
        <td class="mono">${escapeHtml(n.action)}</td>
        <td>${escapeHtml(n.note_text)}</td>
        <td class="muted">${new Date(n.created_at).toLocaleString('en-IN')}</td>
      </tr>`
      )
      .join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>MedAudit Report — ${escapeHtml(bill.bill_reference)}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      color: #141716;
      background: #ffffff;
      padding: 36px 40px;
      max-width: 920px;
      margin: 0 auto;
      line-height: 1.5;
      font-size: 13px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding-bottom: 18px;
      border-bottom: 2px solid #0c3b36;
      margin-bottom: 20px;
    }
    .brand { font-size: 20px; font-weight: 700; color: #0c3b36; letter-spacing: -0.02em; }
    .subtitle { font-size: 12px; color: #727b77; margin-top: 2px; }
    .doc-meta { text-align: right; font-size: 11.5px; color: #727b77; }
    h2 {
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #0c3b36;
      margin: 24px 0 10px;
      padding-bottom: 5px;
      border-bottom: 1px solid #e5e3db;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px 18px;
      background: #f6f5f0;
      border: 1px solid #e5e3db;
      border-radius: 6px;
      padding: 14px 16px;
      margin-bottom: 12px;
    }
    .meta-label { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em; color: #727b77; }
    .meta-val { font-size: 13px; font-weight: 600; color: #141716; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin: 8px 0 16px; font-size: 12.5px; }
    th, td { border-bottom: 1px solid #e5e3db; padding: 8px 10px; text-align: left; vertical-align: top; }
    th {
      background: #f6f5f0;
      font-size: 10.5px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #525856;
    }
    .row-flag td:first-child { box-shadow: inset 3px 0 0 #b42318; }
    .row-flag { background: #fffafa; }
    .row-review td:first-child { box-shadow: inset 3px 0 0 #945610; }
    .row-review { background: #fffdf8; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-variant-numeric: tabular-nums; }
    .right { text-align: right; }
    .muted { color: #727b77; }
    .pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid;
      font-weight: 600;
      font-size: 10.5px;
      letter-spacing: 0.02em;
    }
    .disclaimer {
      background: #f6f5f0;
      border: 1px solid #d3d0c5;
      border-left: 3px solid #0c3b36;
      padding: 10px 14px;
      margin: 18px 0;
      border-radius: 4px;
      font-size: 11.5px;
      color: #4a524f;
    }
    .footer {
      text-align: center;
      font-size: 11px;
      color: #727b77;
      margin-top: 28px;
      padding-top: 12px;
      border-top: 1px solid #e5e3db;
    }
    @media print {
      body { padding: 14px 18px; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">MedAudit</div>
      <div class="subtitle">Medical Bill Verification &amp; Expense Audit Report</div>
    </div>
    <div class="doc-meta">
      <div><strong>Invoice Ref:</strong> <span class="mono">${escapeHtml(bill.bill_reference)}</span></div>
      <div>Generated: ${new Date().toLocaleString('en-IN')}</div>
      <div style="margin-top:4px;"><span class="pill" style="${badgeStyle[bill.status] || badgeStyle.DRAFT}">${escapeHtml(bill.status)}</span></div>
    </div>
  </div>

  <div class="disclaimer"><strong>Notice:</strong> ${DISCLAIMER}</div>

  <h2>Bill Summary</h2>
  <div class="meta-grid">
    <div><div class="meta-label">Provider</div><div class="meta-val">${escapeHtml(bill.provider_name)}</div></div>
    <div><div class="meta-label">Bill Date</div><div class="meta-val">${billDate}</div></div>
    <div><div class="meta-label">Submitted By</div><div class="meta-val">${escapeHtml(bill.owner_id?.name || 'N/A')}</div></div>
    <div><div class="meta-label">Line Subtotal</div><div class="meta-val mono">${formatINR(bill.subtotal)}</div></div>
    <div><div class="meta-label">Tax / Discount</div><div class="meta-val mono">${formatINR(bill.tax_total)} / -${formatINR(bill.discount_total)}</div></div>
    <div><div class="meta-label">Declared Grand Total</div><div class="meta-val mono" style="color:#0c3b36;">${formatINR(bill.grand_total)}</div></div>
  </div>

  <h2>Itemized Charges (${items.length})</h2>
  <table>
    <thead>
      <tr><th>#</th><th>Description</th><th>Category</th><th class="right">Qty</th><th class="right">Unit Price</th><th class="right">Tax</th><th class="right">Discount</th><th class="right">Total</th></tr>
    </thead>
    <tbody>${itemsHtml || '<tr><td colspan="8" class="muted" style="text-align:center;">No line items recorded</td></tr>'}</tbody>
  </table>

  ${
    latestRun
      ? `
  <h2>Audit Run Snapshot</h2>
  <div class="meta-grid">
    <div><div class="meta-label">Run ID</div><div class="meta-val mono" style="font-size:11.5px;">${latestRun._id}</div></div>
    <div><div class="meta-label">Executed By</div><div class="meta-val">${escapeHtml(latestRun.executed_by?.name || 'N/A')}</div></div>
    <div><div class="meta-label">Timestamp</div><div class="meta-val">${runDate}</div></div>
    <div><div class="meta-label">Overall Status</div><div class="meta-val"><span class="pill" style="${badgeStyle[latestRun.overall_status] || badgeStyle.DRAFT}">${escapeHtml(latestRun.overall_status)}</span></div></div>
    <div><div class="meta-label">Non-Pass Outcomes</div><div class="meta-val mono">${latestRun.total_flags}</div></div>
    <div><div class="meta-label">Engine Version</div><div class="meta-val mono">${escapeHtml(latestRun.engine_version || '1.0.0')}</div></div>
  </div>

  <h2>Rule Evaluation Outcomes (${results.length})</h2>
  <table>
    <thead><tr><th style="width:100px;">Outcome</th><th style="width:130px;">Rule</th><th>Explanation</th></tr></thead>
    <tbody>${resultsHtml || '<tr><td colspan="3" class="muted" style="text-align:center;">No rule results</td></tr>'}</tbody>
  </table>`
      : '<h2>Audit Status</h2><p class="muted">This bill has not been audited yet.</p>'
  }

  ${
    notes.length > 0
      ? `
  <h2>Reviewer Notes (${notes.length})</h2>
  <table>
    <thead><tr><th>Author</th><th>Action</th><th>Note</th><th>Timestamp</th></tr></thead>
    <tbody>${notesHtml}</tbody>
  </table>`
      : ''
  }

  <div class="disclaimer"><strong>Notice:</strong> ${DISCLAIMER}</div>
  <div class="footer">MedAudit v1.0.0 &mdash; Medical Bill Verification &amp; Expense Auditing</div>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    next(err);
  }
};
