import { Category } from '../models/Category.js';
import { Application } from '../models/Application.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/sanitize.js';

export const listCategories = asyncHandler(async (_req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ order: 1, name: 1 }).lean(),
    Application.aggregate([
      { $match: { published: true } },
      { $unwind: '$categoryIds' },
      { $group: { _id: '$categoryIds', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  const items = categories.map((cat) => ({
    ...cat,
    applicationCount: countMap.get(String(cat._id)) || 0,
  }));

  res.json({ success: true, items });
});

export const getCategoryBySlug = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug }).lean();
  if (!category) {
    throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  }

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 18));
  const skip = (page - 1) * limit;

  const [applications, total] = await Promise.all([
    Application.find({ published: true, categoryIds: category._id })
      .sort({ editorPick: -1, upvoteCount: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('categoryIds', 'name slug icon')
      .lean(),
    Application.countDocuments({ published: true, categoryIds: category._id }),
  ]);

  res.json({
    success: true,
    category: { ...category, applicationCount: total },
    applications,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const slug = req.body.slug ? slugify(req.body.slug) : slugify(req.body.name);
  const category = await Category.create({ ...req.body, slug });
  res.status(201).json({ success: true, item: category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if (updates.slug) updates.slug = slugify(updates.slug);

  const category = await Category.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true });
  if (!category) {
    throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  }
  res.json({ success: true, item: category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) {
    throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  }
  res.json({ success: true, message: 'Category deleted' });
});
