const ReferenceCategory = require('../models/ReferenceCategory');
const { toPaise } = require('../services/auditEngine/money');

exports.getCategories = async (req, res, next) => {
  try {
    const filter = req.query.all === 'true' && req.user && req.user.role === 'ADMIN' ? {} : { active: true };
    const categories = await ReferenceCategory.find(filter).sort({ name: 1 });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
};

exports.getCategoryById = async (req, res, next) => {
  try {
    const category = await ReferenceCategory.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found', details: null });
    }
    res.json({ category });
  } catch (err) {
    next(err);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { category_code, name, description, reference_min, reference_max, unit } = req.body;

    const existing = await ReferenceCategory.findOne({ category_code: category_code.toUpperCase().trim() });
    if (existing) {
      return res.status(400).json({ error: 'Category code already exists', details: null });
    }

    const category = await ReferenceCategory.create({
      category_code: category_code.toUpperCase().trim(),
      name: name.trim(),
      description: description || '',
      reference_min: toPaise(reference_min),
      reference_max: toPaise(reference_max),
      unit: unit || 'INR',
      active: true,
    });

    res.status(201).json({ message: 'Category created', category });
  } catch (err) {
    next(err);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const category = await ReferenceCategory.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found', details: null });
    }

    const { name, description, reference_min, reference_max, unit, active } = req.body;

    if (name !== undefined) category.name = name.trim();
    if (description !== undefined) category.description = description;
    if (reference_min !== undefined) category.reference_min = toPaise(reference_min);
    if (reference_max !== undefined) category.reference_max = toPaise(reference_max);
    if (unit !== undefined) category.unit = unit;
    if (active !== undefined) category.active = Boolean(active);

    await category.save();
    res.json({ message: 'Category updated', category });
  } catch (err) {
    next(err);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const category = await ReferenceCategory.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found', details: null });
    }
    category.active = false;
    await category.save();
    res.json({ message: 'Category deactivated successfully' });
  } catch (err) {
    next(err);
  }
};
