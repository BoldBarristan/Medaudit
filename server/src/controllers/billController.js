const path = require('path');
const fs = require('fs');
const Bill = require('../models/Bill');
const BillLineItem = require('../models/BillLineItem');
const AuditRun = require('../models/AuditRun');
const AuditResult = require('../models/AuditResult');
const ReviewNote = require('../models/ReviewNote');
const { extractBillData } = require('../services/extractionService');
const { toPaise, calculateLineTotal, addPaise } = require('../services/auditEngine/money');
const env = require('../config/env');

/**
 * Helper to check whether user owns the bill or is reviewer/admin
 */
function checkBillAccess(bill, user, requireOwnership = false) {
  if (user.role === 'ADMIN') return true;
  if (!requireOwnership && user.role === 'REVIEWER') return true;
  const ownerId = bill.owner_id?._id ? bill.owner_id._id.toString() : bill.owner_id?.toString();
  const userId = user._id ? user._id.toString() : user.user_id?.toString();
  return ownerId === userId;
}

// 1. POST /api/bills - Upload document & create DRAFT bill
exports.uploadBill = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No bill file uploaded', details: null });
    }

    // Call OCR / extraction module (returns null initially per A3)
    const extractedData = await extractBillData(req.file);

    const draftReference = req.body.bill_reference || `DRAFT-${Date.now().toString().slice(-6)}`;
    const providerName = req.body.provider_name || 'Pending Verification';
    const billDate = req.body.bill_date ? new Date(req.body.bill_date) : new Date();

    const bill = await Bill.create({
      owner_id: req.user._id,
      bill_reference: draftReference,
      provider_name: providerName,
      bill_date: billDate,
      currency: 'INR',
      subtotal: 0,
      tax_total: 0,
      discount_total: 0,
      grand_total: 0,
      file_uri: req.file.filename,
      file_original_name: req.file.originalname,
      file_mime_type: req.file.mimetype,
      status: 'DRAFT',
    });

    res.status(201).json({
      message: 'Bill file uploaded successfully. Please review or enter line items.',
      bill,
      extracted: extractedData,
    });
  } catch (err) {
    next(err);
  }
};

// 2. POST /api/bills/manual - Create bill manually with line items
exports.createManualBill = async (req, res, next) => {
  try {
    const {
      bill_reference,
      provider_name,
      bill_date,
      currency = 'INR',
      grand_total,
      tax_total = 0,
      discount_total = 0,
      items = [],
      status = 'READY',
    } = req.body;

    const declaredGrandTotalPaise = toPaise(grand_total);
    const declaredTaxPaise = toPaise(tax_total);
    const declaredDiscountPaise = toPaise(discount_total);

    // Calculate subtotal from items with integer paise
    let calculatedSubtotalPaise = 0;
    const processedItems = items.map((item) => {
      const qty = Number(item.quantity) || 1;
      const unitPricePaise = toPaise(item.unit_price);
      const taxAmountPaise = toPaise(item.tax_amount || 0);
      const discountAmountPaise = toPaise(item.discount_amount || 0);
      const lineTotalPaise = calculateLineTotal(qty, unitPricePaise, taxAmountPaise, discountAmountPaise);

      calculatedSubtotalPaise += Math.round(qty * unitPricePaise);

      return {
        category_id: item.category_id || null,
        description: item.description.trim(),
        quantity: qty,
        unit_price: unitPricePaise,
        tax_amount: taxAmountPaise,
        discount_amount: discountAmountPaise,
        line_total: lineTotalPaise,
        source_confidence: item.source_confidence || null,
      };
    });

    const bill = await Bill.create({
      owner_id: req.user._id,
      bill_reference: bill_reference.trim(),
      provider_name: provider_name.trim(),
      bill_date: new Date(bill_date),
      currency: currency.toUpperCase(),
      subtotal: calculatedSubtotalPaise,
      tax_total: declaredTaxPaise,
      discount_total: declaredDiscountPaise,
      grand_total: declaredGrandTotalPaise,
      status: ['DRAFT', 'READY'].includes(status) ? status : 'READY',
    });

    let createdItems = [];
    if (processedItems.length > 0) {
      createdItems = await BillLineItem.insertMany(
        processedItems.map((item) => ({ ...item, bill_id: bill._id }))
      );
    }

    res.status(201).json({
      message: 'Bill created successfully',
      bill,
      items: createdItems,
    });
  } catch (err) {
    next(err);
  }
};

// 3. GET /api/bills - Search and filter bills
exports.getBills = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      provider,
      reference,
      date_from,
      date_to,
      min_amount,
      max_amount,
    } = req.query;

    const query = {};

    // Ownership filter: Users only see their bills; Reviewers & Admins can see all
    if (req.user.role === 'USER') {
      query.owner_id = req.user._id;
    }

    if (status) {
      query.status = status;
    }

    if (provider) {
      query.provider_name = { $regex: provider.trim(), $options: 'i' };
    }

    if (reference) {
      query.bill_reference = { $regex: reference.trim(), $options: 'i' };
    }

    if (date_from || date_to) {
      query.bill_date = {};
      if (date_from) query.bill_date.$gte = new Date(date_from);
      if (date_to) query.bill_date.$lte = new Date(date_to);
    }

    if (min_amount !== undefined || max_amount !== undefined) {
      query.grand_total = {};
      if (min_amount !== undefined) query.grand_total.$gte = toPaise(min_amount);
      if (max_amount !== undefined) query.grand_total.$lte = toPaise(max_amount);
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const [bills, total] = await Promise.all([
      Bill.find(query)
        .populate('owner_id', 'name email')
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limitNum),
      Bill.countDocuments(query),
    ]);

    res.json({
      bills,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    next(err);
  }
};

// 4. GET /api/bills/:id - Single bill with line items, category info & audit results
exports.getBillById = async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id).populate('owner_id', 'name email');
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found', details: null });
    }

    if (!checkBillAccess(bill, req.user)) {
      return res.status(403).json({ error: 'Forbidden: Access denied to other users bills', details: null });
    }

    const items = await BillLineItem.find({ bill_id: bill._id }).populate('category_id');
    const latestAuditRun = await AuditRun.findOne({ bill_id: bill._id })
      .sort({ started_at: -1 })
      .populate('executed_by', 'name email');

    let auditResults = [];
    if (latestAuditRun) {
      auditResults = await AuditResult.find({ audit_run_id: latestAuditRun._id });
    }

    const reviewNotes = await ReviewNote.find({ bill_id: bill._id })
      .populate('author_id', 'name role')
      .sort({ created_at: 1 });

    res.json({
      bill,
      items,
      latestAuditRun,
      auditResults,
      reviewNotes,
    });
  } catch (err) {
    next(err);
  }
};

// 5. PUT /api/bills/:id - Update bill header and line items
exports.updateBill = async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found', details: null });
    }

    if (!checkBillAccess(bill, req.user, true)) {
      return res.status(403).json({ error: 'Forbidden: You can only edit your own bills', details: null });
    }

    const {
      bill_reference,
      provider_name,
      bill_date,
      currency,
      grand_total,
      tax_total,
      discount_total,
      items,
      status,
    } = req.body;

    if (bill_reference !== undefined) bill.bill_reference = bill_reference.trim();
    if (provider_name !== undefined) bill.provider_name = provider_name.trim();
    if (bill_date !== undefined) bill.bill_date = new Date(bill_date);
    if (currency !== undefined) bill.currency = currency.toUpperCase();
    if (grand_total !== undefined) bill.grand_total = toPaise(grand_total);
    if (tax_total !== undefined) bill.tax_total = toPaise(tax_total);
    if (discount_total !== undefined) bill.discount_total = toPaise(discount_total);

    // If bill data is updated and it was already audited, mark back as READY for re-audit
    if (bill.status === 'AUDITED' || bill.status === 'FLAGGED' || bill.status === 'REVIEW') {
      bill.status = 'READY';
    } else if (status && ['DRAFT', 'READY'].includes(status)) {
      bill.status = status;
    }

    let updatedItems = [];
    if (Array.isArray(items)) {
      await BillLineItem.deleteMany({ bill_id: bill._id });

      let calculatedSubtotalPaise = 0;
      const processedItems = items.map((item) => {
        const qty = Number(item.quantity) || 1;
        const unitPricePaise = toPaise(item.unit_price);
        const taxAmountPaise = toPaise(item.tax_amount || 0);
        const discountAmountPaise = toPaise(item.discount_amount || 0);
        const lineTotalPaise = calculateLineTotal(qty, unitPricePaise, taxAmountPaise, discountAmountPaise);

        calculatedSubtotalPaise += Math.round(qty * unitPricePaise);

        return {
          bill_id: bill._id,
          category_id: item.category_id || null,
          description: (item.description || '').trim(),
          quantity: qty,
          unit_price: unitPricePaise,
          tax_amount: taxAmountPaise,
          discount_amount: discountAmountPaise,
          line_total: lineTotalPaise,
          source_confidence: item.source_confidence || null,
        };
      });

      bill.subtotal = calculatedSubtotalPaise;
      if (processedItems.length > 0) {
        updatedItems = await BillLineItem.insertMany(processedItems);
      }
    }

    await bill.save();

    res.json({
      message: 'Bill updated successfully',
      bill,
      items: updatedItems,
    });
  } catch (err) {
    next(err);
  }
};

// 6. DELETE /api/bills/:id - Delete bill and related records
exports.deleteBill = async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found', details: null });
    }

    if (!checkBillAccess(bill, req.user, true)) {
      return res.status(403).json({ error: 'Forbidden: You can only delete your own bills', details: null });
    }

    // Delete associated line items, runs, results, notes
    await Promise.all([
      BillLineItem.deleteMany({ bill_id: bill._id }),
      AuditRun.deleteMany({ bill_id: bill._id }),
      ReviewNote.deleteMany({ bill_id: bill._id }),
      Bill.findByIdAndDelete(bill._id),
    ]);

    // Delete physical file if exists
    if (bill.file_uri) {
      const filePath = path.join(env.UPLOAD_DIR, bill.file_uri);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (unlinkErr) {
          console.warn(`[DeleteBill] Failed to unlink file ${filePath}:`, unlinkErr.message);
        }
      }
    }

    res.json({ message: 'Bill and associated records deleted successfully' });
  } catch (err) {
    next(err);
  }
};

// 7. GET /api/bills/:id/file - Authenticated download/preview of original bill file
exports.getBillFile = async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found', details: null });
    }

    if (!checkBillAccess(bill, req.user)) {
      return res.status(403).json({ error: 'Forbidden: Access denied to other users bill file', details: null });
    }

    if (!bill.file_uri) {
      return res.status(404).json({ error: 'No attached document found for this bill', details: null });
    }

    const filePath = path.join(env.UPLOAD_DIR, bill.file_uri);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Attached file not found on disk', details: null });
    }

    if (bill.file_mime_type) {
      res.setHeader('Content-Type', bill.file_mime_type);
    }
    res.setHeader('Content-Disposition', `inline; filename="${bill.file_original_name || bill.file_uri}"`);

    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    next(err);
  }
};
