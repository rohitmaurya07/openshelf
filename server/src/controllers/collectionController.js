import crypto from 'crypto';
import { Collection } from '../models/Collection.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/sanitize.js';

export const listCollections = asyncHandler(async (req, res) => {
  const filter = { visibility: 'public' };
  if (req.query.editorial === 'true') filter.isEditorial = true;
  if (req.query.editorial === 'false') filter.isEditorial = false;

  const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 24));
  const items = await Collection.find(filter)
    .sort({ isEditorial: -1, updatedAt: -1 })
    .limit(limit)
    .populate('creator', 'name username avatar')
    .populate({
      path: 'applications',
      match: { published: true },
      select: 'name slug tagline logo pricingModel isOpenSource',
      options: { limit: 6 },
    })
    .lean();

  res.json({ success: true, items });
});

export const getCollectionBySlug = asyncHandler(async (req, res) => {
  const col = await Collection.findOne({ slug: req.params.slug })
    .populate('creator', 'name username avatar bio')
    .populate({
      path: 'applications',
      match: { published: true },
      populate: { path: 'categoryIds', select: 'name slug icon' },
    })
    .lean();

  if (!col) {
    throw new AppError('Collection not found', 404, 'COLLECTION_NOT_FOUND');
  }

  const isOwner = req.user && String(col.creator._id) === String(req.user._id);
  if (col.visibility === 'private' && !isOwner && req.user?.role !== 'admin') {
    throw new AppError('This collection is private', 403, 'FORBIDDEN');
  }

  const isSaved = req.user
    ? (col.savedBy || []).some((id) => String(id) === String(req.user._id))
    : false;

  res.json({ success: true, item: { ...col, isSaved } });
});

export const createCollection = asyncHandler(async (req, res) => {
  const baseSlug = slugify(req.body.title) || 'collection';
  const suffix = crypto.randomBytes(2).toString('hex');
  const slug = `${baseSlug}-${suffix}`;

  const col = await Collection.create({
    title: req.body.title,
    slug,
    description: req.body.description || '',
    coverImage: req.body.coverImage || '',
    applications: req.body.applications || [],
    visibility: req.body.visibility || 'public',
    creator: req.user._id,
    isEditorial: req.user.role === 'admin' && Boolean(req.body.isEditorial),
  });

  res.status(201).json({ success: true, item: col });
});

export const updateCollection = asyncHandler(async (req, res) => {
  const col = await Collection.findById(req.params.id);
  if (!col) {
    throw new AppError('Collection not found', 404, 'COLLECTION_NOT_FOUND');
  }

  const isOwner = String(col.creator) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Not authorized to edit this collection', 403, 'FORBIDDEN');
  }

  const allowed = ['title', 'description', 'coverImage', 'applications', 'visibility'];
  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      col[field] = req.body[field];
    }
  }
  await col.save();

  res.json({ success: true, item: col });
});

export const deleteCollection = asyncHandler(async (req, res) => {
  const col = await Collection.findById(req.params.id);
  if (!col) {
    throw new AppError('Collection not found', 404, 'COLLECTION_NOT_FOUND');
  }

  const isOwner = String(col.creator) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Not authorized to delete this collection', 403, 'FORBIDDEN');
  }

  await col.deleteOne();
  res.json({ success: true, message: 'Collection deleted' });
});

export const toggleSaveCollection = asyncHandler(async (req, res) => {
  const col = await Collection.findById(req.params.id);
  if (!col) {
    throw new AppError('Collection not found', 404, 'COLLECTION_NOT_FOUND');
  }

  const userId = String(req.user._id);
  const exists = col.savedBy.some((id) => String(id) === userId);
  if (exists) {
    col.savedBy = col.savedBy.filter((id) => String(id) !== userId);
  } else {
    col.savedBy.push(req.user._id);
  }
  await col.save();

  res.json({ success: true, saved: !exists, savedCount: col.savedBy.length });
});
