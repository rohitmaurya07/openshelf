import { Review } from '../models/Review.js';
import { Application } from '../models/Application.js';
import { Report } from '../models/Report.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

async function recalculateAppRating(appId) {
  const stats = await Review.aggregate([
    { $match: { application: appId, status: 'published' } },
    {
      $group: {
        _id: '$application',
        reviewCount: { $sum: 1 },
        averageRating: { $avg: '$rating' },
      },
    },
  ]);

  const reviewCount = stats[0]?.reviewCount || 0;
  const averageRating = stats[0]?.averageRating ? Number(stats[0].averageRating.toFixed(2)) : 0;
  await Application.findByIdAndUpdate(appId, { $set: { reviewCount, averageRating } });
}

export const getAppReviews = asyncHandler(async (req, res) => {
  const items = await Review.find({ application: req.params.id, status: 'published' })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate('user', 'name username avatar')
    .lean();

  res.json({ success: true, items });
});

export const createReview = asyncHandler(async (req, res) => {
  const app = await Application.findById(req.params.id).select('_id');
  if (!app) {
    throw new AppError('Application not found', 404, 'APP_NOT_FOUND');
  }

  const existing = await Review.findOne({ user: req.user._id, application: app._id });
  if (existing) {
    throw new AppError('You have already reviewed this application', 409, 'DUPLICATE_REVIEW');
  }

  const review = await Review.create({
    user: req.user._id,
    application: app._id,
    rating: req.body.rating,
    title: req.body.title,
    content: req.body.content,
  });

  await recalculateAppRating(app._id);
  const populated = await review.populate('user', 'name username avatar');

  res.status(201).json({ success: true, item: populated });
});

export const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new AppError('Review not found', 404, 'REVIEW_NOT_FOUND');
  }

  const isOwner = String(review.user) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin' && req.user.role !== 'moderator') {
    throw new AppError('Not authorized to edit this review', 403, 'FORBIDDEN');
  }

  if (req.body.rating !== undefined) review.rating = req.body.rating;
  if (req.body.title !== undefined) review.title = req.body.title;
  if (req.body.content !== undefined) review.content = req.body.content;
  await review.save();

  await recalculateAppRating(review.application);
  res.json({ success: true, item: review });
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new AppError('Review not found', 404, 'REVIEW_NOT_FOUND');
  }

  const isOwner = String(review.user) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin' && req.user.role !== 'moderator') {
    throw new AppError('Not authorized to delete this review', 403, 'FORBIDDEN');
  }

  const appId = review.application;
  await review.deleteOne();
  await recalculateAppRating(appId);

  res.json({ success: true, message: 'Review deleted' });
});

export const createReport = asyncHandler(async (req, res) => {
  const report = await Report.create({
    reporter: req.user._id,
    targetType: req.body.targetType,
    targetId: req.body.targetId,
    reason: req.body.reason,
    description: req.body.description || '',
  });

  res.status(201).json({ success: true, item: report });
});
