import { User } from '../models/User.js';
import { Bookmark } from '../models/Bookmark.js';
import { Upvote } from '../models/Upvote.js';
import { Collection } from '../models/Collection.js';
import { Review } from '../models/Review.js';
import { Application } from '../models/Application.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getPublicProfile = asyncHandler(async (req, res) => {
  const user = await User.findOne({ username: req.params.username.toLowerCase(), suspended: false })
    .select('name username avatar bio role privacySettings createdAt')
    .lean();

  if (!user) {
    throw new AppError('User profile not found', 404, 'USER_NOT_FOUND');
  }

  const [collections, reviews, submittedApps, bookmarks, upvotes] = await Promise.all([
    Collection.find({ creator: user._id, visibility: 'public' })
      .sort({ updatedAt: -1 })
      .populate('applications', 'name slug logo')
      .lean(),
    Review.find({ user: user._id, status: 'published' })
      .sort({ createdAt: -1 })
      .populate('application', 'name slug logo')
      .lean(),
    Application.find({ submittedBy: user._id, published: true })
      .sort({ createdAt: -1 })
      .select('name slug tagline logo pricingModel isOpenSource')
      .lean(),
    user.privacySettings?.showBookmarks !== false
      ? Bookmark.find({ user: user._id })
          .sort({ createdAt: -1 })
          .limit(24)
          .populate('application', 'name slug tagline logo pricingModel isOpenSource')
          .lean()
      : Promise.resolve([]),
    user.privacySettings?.showUpvotes !== false
      ? Upvote.find({ user: user._id })
          .sort({ createdAt: -1 })
          .limit(24)
          .populate('application', 'name slug tagline logo pricingModel isOpenSource')
          .lean()
      : Promise.resolve([]),
  ]);

  res.json({
    success: true,
    profile: {
      ...user,
      collections,
      reviews,
      submittedApps,
      bookmarks: bookmarks.map((b) => b.application).filter(Boolean),
      upvotes: upvotes.map((u) => u.application).filter(Boolean),
    },
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.name !== undefined) updates.name = req.body.name;
  if (req.body.bio !== undefined) updates.bio = req.body.bio;
  if (req.body.avatar !== undefined) updates.avatar = req.body.avatar;
  if (req.body.privacySettings !== undefined) {
    updates.privacySettings = {
      ...req.user.privacySettings,
      ...req.body.privacySettings,
    };
  }

  const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true }).select(
    '-passwordHash'
  );
  res.json({ success: true, user });
});

export const getMyBookmarks = asyncHandler(async (req, res) => {
  const bookmarks = await Bookmark.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate({
      path: 'application',
      match: { published: true },
      populate: { path: 'categoryIds', select: 'name slug icon' },
    })
    .lean();

  const items = bookmarks.map((b) => b.application).filter(Boolean);
  res.json({ success: true, items });
});

export const getMyCollections = asyncHandler(async (req, res) => {
  const items = await Collection.find({ creator: req.user._id })
    .sort({ updatedAt: -1 })
    .populate('applications', 'name slug logo tagline')
    .lean();

  res.json({ success: true, items });
});

export const toggleFollowCreator = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  if (String(targetId) === String(req.user._id)) {
    throw new AppError('You cannot follow yourself', 400, 'INVALID_ACTION');
  }

  const user = await User.findById(req.user._id);
  const exists = (user.followingCreators || []).some((id) => String(id) === String(targetId));

  if (exists) {
    user.followingCreators = user.followingCreators.filter((id) => String(id) !== String(targetId));
  } else {
    user.followingCreators.push(targetId);
  }
  await user.save();

  res.json({ success: true, following: !exists });
});
