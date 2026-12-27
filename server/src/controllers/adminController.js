import { Application } from '../models/Application.js';
import { Submission } from '../models/Submission.js';
import { User } from '../models/User.js';
import { Bookmark } from '../models/Bookmark.js';
import { Upvote } from '../models/Upvote.js';
import { Review } from '../models/Review.js';
import { Report } from '../models/Report.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { fetchGitHubRepoMetadata } from '../services/githubService.js';

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const [
    totalApplications,
    publishedApplications,
    pendingSubmissions,
    totalUsers,
    totalBookmarks,
    totalUpvotes,
    totalReviews,
    openReports,
    recentSubmissions,
    recentApps,
  ] = await Promise.all([
    Application.countDocuments(),
    Application.countDocuments({ published: true }),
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
  ]);

  res.json({
    success: true,
    stats: {
      totalApplications,
      publishedApplications,
      pendingSubmissions,
      totalUsers,
      totalBookmarks,
      totalUpvotes,
      totalReviews,
      openReports,
    },
    recentActivity: {
      submissions: recentSubmissions,
      applications: recentApps,
    },
  });
});

export const getAdminApps = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30));

  const [items, total] = await Promise.all([
    Application.find()
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('categoryIds', 'name slug')
      .lean(),
    Application.countDocuments(),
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
