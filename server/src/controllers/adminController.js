import { Application } from '../models/Application.js';
import { Category } from '../models/Category.js';
import { Submission } from '../models/Submission.js';
import { User } from '../models/User.js';
import { Bookmark } from '../models/Bookmark.js';
import { Upvote } from '../models/Upvote.js';
import { Review } from '../models/Review.js';
import { Report } from '../models/Report.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/sanitize.js';
import { fetchGitHubRepoMetadata } from '../services/githubService.js';
import {
  searchApplicationCandidates,
  researchApplicationDetails,
} from '../services/aiResearchService.js';

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const [
    totalApplications,
    publishedApplications,
    featuredApplications,
    pendingSubmissions,
    totalUsers,
    totalBookmarks,
    totalUpvotes,
    totalReviews,
    openReports,
    recentSubmissions,
    recentApps,
    categories,
    categoryCounts,
  ] = await Promise.all([
    Application.countDocuments(),
    Application.countDocuments({ published: true }),
    Application.countDocuments({ featured: true }),
    Submission.countDocuments({ status: 'pending' }),
    User.countDocuments(),
    Bookmark.countDocuments(),
    Upvote.countDocuments(),
    Review.countDocuments(),
    Report.countDocuments({ status: 'open' }),
    Submission.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('submittedBy', 'name username')
      .lean(),
    Application.find()
      .sort({ updatedAt: -1 })
      .limit(5)
      .select('name slug published featured hiddenGem updatedAt')
      .lean(),
    Category.find().sort({ order: 1, name: 1 }).select('name slug').lean(),
    Application.aggregate([
      { $unwind: '$categoryIds' },
      { $group: { _id: '$categoryIds', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(categoryCounts.map((c) => [String(c._id), c.count]));
  const categoryStats = categories.map((cat) => ({
    _id: cat._id,
    name: cat.name,
    slug: cat.slug,
    count: countMap.get(String(cat._id)) || 0,
  }));

  res.json({
    success: true,
    stats: {
      totalApplications,
      publishedApplications,
      draftApplications: Math.max(0, totalApplications - publishedApplications),
      featuredApplications,
      pendingSubmissions,
      totalUsers,
      totalBookmarks,
      totalUpvotes,
      totalReviews,
      openReports,
    },
    categoryStats,
    recentActivity: {
      submissions: recentSubmissions,
      applications: recentApps,
    },
  });
});

export const getAdminApps = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));

  const filter = {};
  if (req.query.q && String(req.query.q).trim()) {
    const rx = new RegExp(escapeRegex(String(req.query.q).trim()), 'i');
    filter.$or = [{ name: rx }, { tagline: rx }, { slug: rx }, { tags: rx }];
  }
  if (req.query.category) {
    filter.categoryIds = req.query.category;
  }
  if (req.query.status === 'published') filter.published = true;
  if (req.query.status === 'draft') filter.published = false;
  if (req.query.status === 'featured') filter.featured = true;

  const [items, total] = await Promise.all([
    Application.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('categoryIds', 'name slug')
      .lean(),
    Application.countDocuments(filter),
  ]);

  res.json({
    success: true,
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const getAdminUsers = asyncHandler(async (_req, res) => {
  const items = await User.find()
    .sort({ createdAt: -1 })
    .limit(100)
    .select('name username email role emailVerified suspended createdAt')
    .lean();

  res.json({ success: true, items });
});

export const updateAdminUser = asyncHandler(async (req, res) => {
  const allowed = {};
  if (req.body.role && ['user', 'moderator', 'admin'].includes(req.body.role)) {
    allowed.role = req.body.role;
  }
  if (typeof req.body.suspended === 'boolean') {
    allowed.suspended = req.body.suspended;
  }

  const user = await User.findByIdAndUpdate(req.params.id, { $set: allowed }, { new: true }).select(
    '-passwordHash'
  );
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }
  res.json({ success: true, item: user });
});

export const verifyApp = asyncHandler(async (req, res) => {
  const app = await Application.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        lastVerifiedAt: new Date(),
        ...(typeof req.body.licenseVerified === 'boolean'
          ? { licenseVerified: req.body.licenseVerified }
          : {}),
      },
    },
    { new: true }
  );

  if (!app) {
    throw new AppError('Application not found', 404, 'APP_NOT_FOUND');
  }

  res.json({ success: true, item: app });
});

export const refreshAppGitHub = asyncHandler(async (req, res) => {
  const app = await Application.findById(req.params.id);
  if (!app) {
    throw new AppError('Application not found', 404, 'APP_NOT_FOUND');
  }
  if (!app.githubUrl) {
    throw new AppError('This application does not have a GitHub repository URL', 400, 'NO_GITHUB_URL');
  }

  const result = await fetchGitHubRepoMetadata(app.githubUrl);
  if (!result.ok) {
    throw new AppError(`GitHub sync failed: ${result.reason}`, 502, 'GITHUB_SYNC_FAILED');
  }

  app.repositoryOwner = result.owner;
  app.repositoryName = result.repo;
  app.githubMetadata = result.metadata;
  app.lastVerifiedAt = new Date();
  if (result.licenseVerified) {
    app.license = result.license;
    app.licenseVerified = true;
  }
  await app.save();

  res.json({ success: true, item: app });
});

export const aiSearchApplications = asyncHandler(async (req, res) => {
  const candidates = await searchApplicationCandidates(req.body.query);
  res.json({ success: true, candidates });
});

export const aiResearchApplication = asyncHandler(async (req, res) => {
  const result = await researchApplicationDetails({
    query: req.body.query,
    candidate: req.body.candidate,
  });
  res.json({ success: true, item: result });
});

export const getReports = asyncHandler(async (_req, res) => {
  const items = await Report.find()
    .sort({ createdAt: -1 })
    .limit(50)
    .populate('reporter', 'name username')
    .lean();

  res.json({ success: true, items });
});

export const resolveReport = asyncHandler(async (req, res) => {
  const status = ['resolved', 'dismissed', 'open'].includes(req.body.status)
    ? req.body.status
    : 'resolved';
  const report = await Report.findByIdAndUpdate(
    req.params.id,
    { $set: { status, resolvedBy: req.user._id } },
    { new: true }
  );
  if (!report) {
    throw new AppError('Report not found', 404, 'REPORT_NOT_FOUND');
  }
  res.json({ success: true, item: report });
});
