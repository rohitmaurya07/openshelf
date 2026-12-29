import { Application } from '../models/Application.js';
import { Category } from '../models/Category.js';
import { Bookmark } from '../models/Bookmark.js';
import { Upvote } from '../models/Upvote.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex, slugify } from '../utils/sanitize.js';
import { normalizeUrlForDedup, parseGitHubRepoUrl, validateSafeHttpUrl } from '../utils/url.js';
import { fetchGitHubRepoMetadata } from '../services/githubService.js';

function buildSortStage(sort = 'popular') {
  switch (sort) {
    case 'newest':
      return { createdAt: -1 };
    case 'updated':
      return { 'githubMetadata.pushedAt': -1, updatedAt: -1 };
    case 'bookmarked':
      return { bookmarkCount: -1, upvoteCount: -1 };
    case 'editorial':
      return { editorPick: -1, featured: -1, upvoteCount: -1 };
    case 'popular':
    default:
      return { upvoteCount: -1, bookmarkCount: -1, createdAt: -1 };
  }
}

async function buildFilterQuery(query) {
  const filter = { published: true };

  if (query.openSource === 'true') filter.isOpenSource = true;
  if (query.openSource === 'false') filter.isOpenSource = false;
  if (query.licenseVerified === 'true') filter.licenseVerified = true;
  if (query.usesRust === 'true') filter['techStack.usesRust'] = true;
  if (query.primaryRust === 'true') filter['techStack.isPrimaryRust'] = true;
  if (query.interesting === 'true') {
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [
        { hiddenGem: true },
        { applicationType: { $in: ['Experimental', 'Indie'] } },
        { applicationTypes: 'Experimental Software' },
      ],
    });
  }
  if (query.pricing) filter.pricingModel = query.pricing;
  if (query.type) filter.applicationType = query.type;
  if (query.applicationType) filter.applicationTypes = query.applicationType;
  if (query.platform) filter.platforms = query.platform;
  if (query.license) filter.license = new RegExp(`^${escapeRegex(query.license)}$`, 'i');
  if (query.featured === 'true') filter.featured = true;
  if (query.hiddenGem === 'true') filter.hiddenGem = true;
  if (query.editorPick === 'true') filter.editorPick = true;
  if (query.recentlyUpdated === 'true') {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    filter.$or = [
      { 'githubMetadata.pushedAt': { $gte: thirtyDaysAgo } },
      { updatedAt: { $gte: thirtyDaysAgo } },
    ];
  }

  if (query.category) {
    const cat = await Category.findOne({ slug: query.category }).select('_id');
    if (cat) {
      filter.categoryIds = cat._id;
    } else {
      filter.categoryIds = null;
    }
  }

  if (query.tag) {
    filter.tags = String(query.tag).toLowerCase();
  }

  if (query.q && String(query.q).trim()) {
    const term = String(query.q).trim();
    const rx = new RegExp(escapeRegex(term), 'i');
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [
        { name: rx },
        { tagline: rx },
        { description: rx },
        { tags: rx },
        { publisherName: rx },
      ],
    });
  }

  return filter;
}

async function attachUserFlags(apps, userId) {
  if (!userId || !apps.length) return apps;
  const appIds = apps.map((a) => a._id);
  const [bookmarks, upvotes] = await Promise.all([
    Bookmark.find({ user: userId, application: { $in: appIds } }).select('application').lean(),
    Upvote.find({ user: userId, application: { $in: appIds } }).select('application').lean(),
  ]);
  const bookmarkedSet = new Set(bookmarks.map((b) => String(b.application)));
  const upvotedSet = new Set(upvotes.map((u) => String(u.application)));

  return apps.map((app) => ({
    ...app,
    isBookmarked: bookmarkedSet.has(String(app._id)),
    isUpvoted: upvotedSet.has(String(app._id)),
  }));
}

export const listApps = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 18));
  const skip = (page - 1) * limit;

  const filter = await buildFilterQuery(req.query);
  const sortStage = buildSortStage(req.query.sort);

  const [items, total] = await Promise.all([
    Application.find(filter)
      .sort(sortStage)
      .skip(skip)
      .limit(limit)
      .populate('categoryIds', 'name slug icon')
      .lean(),
    Application.countDocuments(filter),
  ]);

  const enriched = await attachUserFlags(items, req.user?._id);

  res.json({
    success: true,
    items: enriched,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

export const searchApps = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 8));

  if (!q) {
    return res.json({ success: true, items: [] });
  }

  const rx = new RegExp(escapeRegex(q), 'i');
  const items = await Application.find({
    published: true,
    $or: [{ name: rx }, { tagline: rx }, { tags: rx }, { publisherName: rx }],
  })
    .sort({ upvoteCount: -1, featured: -1 })
    .limit(limit)
    .select('name slug tagline logo pricingModel isOpenSource licenseVerified categoryIds')
    .populate('categoryIds', 'name slug')
    .lean();

  res.json({ success: true, items });
});

export const getFeaturedApps = asyncHandler(async (req, res) => {
  const items = await Application.find({
    published: true,
    $or: [{ editorPick: true }, { featured: true }],
  })
    .sort({ editorPick: -1, featured: -1, upvoteCount: -1 })
    .limit(8)
    .populate('categoryIds', 'name slug icon')
    .lean();

  const enriched = await attachUserFlags(items, req.user?._id);
  res.json({ success: true, items: enriched });
});

function scoreAppCompleteness(app) {
  let score = 0;
  if (app.logo) score += 2;
  if (app.tagline) score += 1;
  if (app.description) score += 1;
  if (app.officialWebsite) score += 1;
  if (app.githubUrl) score += 2;
  if (app.categoryIds?.length > 0) score += 1;
  if (app.editorial?.advantages?.length > 0) score += 2;
  if (app.editorial?.bestSuitedFor?.length > 0) score += 2;
  if (
    app.techStack?.languages?.length > 0 ||
    app.techStack?.frameworks?.length > 0 ||
    app.techStack?.databases?.length > 0
  ) {
    score += 2;
  }
  return score;
}

export const getRandomFeaturedApp = asyncHandler(async (req, res) => {
  const excludeId = req.query.exclude ? String(req.query.exclude).trim() : '';

  const allPublished = await Application.find({ published: true })
    .populate('categoryIds', 'name slug icon')
    .lean();

  if (allPublished.length === 0) {
    return res.json({ success: true, item: null, totalPublished: 0, hasAlternatives: false });
  }

  const filtered =
    excludeId && allPublished.length > 1
      ? allPublished.filter((app) => String(app._id) !== excludeId)
      : allPublished;

  const candidates = filtered.length > 0 ? filtered : allPublished;
  const scored = candidates.map((app) => ({ app, score: scoreAppCompleteness(app) }));
  const maxScore = Math.max(...scored.map((entry) => entry.score));
  const preferredPool = scored
    .filter((entry) => entry.score >= Math.max(1, maxScore - 3))
    .map((entry) => entry.app);

  const pool = preferredPool.length > 0 ? preferredPool : candidates;
  const selected = pool[Math.floor(Math.random() * pool.length)];

  const [enriched] = await attachUserFlags([selected], req.user?._id);

  res.json({
    success: true,
    item: enriched,
    totalPublished: allPublished.length,
    hasAlternatives: allPublished.length > 1,
  });
});

export const getTrendingApps = asyncHandler(async (req, res) => {
  const period = req.query.period === 'month' ? 'month' : 'week';
  const items = await Application.find({ published: true })
    .sort({ upvoteCount: -1, bookmarkCount: -1, viewsCount: -1, createdAt: -1 })
    .limit(12)
    .populate('categoryIds', 'name slug icon')
    .lean();

  const enriched = await attachUserFlags(items, req.user?._id);
  res.json({ success: true, period, items: enriched });
});

export const getHiddenGems = asyncHandler(async (req, res) => {
  const items = await Application.find({ published: true, hiddenGem: true })
    .sort({ createdAt: -1 })
    .limit(24)
    .populate('categoryIds', 'name slug icon')
    .lean();

  const enriched = await attachUserFlags(items, req.user?._id);
  res.json({ success: true, items: enriched });
});

export const getAppBySlug = asyncHandler(async (req, res) => {
  const app = await Application.findOne({ slug: req.params.slug, published: true })
    .populate('categoryIds', 'name slug icon description')
    .populate('submittedBy', 'name username avatar')
    .lean();

  if (!app) {
    throw new AppError('Application not found', 404, 'APP_NOT_FOUND');
  }

  Application.updateOne({ _id: app._id }, { $inc: { viewsCount: 1 } }).catch(() => {});

  const [enriched] = await attachUserFlags([app], req.user?._id);
  res.json({ success: true, item: enriched });
});

export const getSimilarApps = asyncHandler(async (req, res) => {
  const target = await Application.findById(req.params.id).lean();
  if (!target) {
    throw new AppError('Application not found', 404, 'APP_NOT_FOUND');
  }

  const similar = await Application.find({
    _id: { $ne: target._id },
    published: true,
    $or: [
      { categoryIds: { $in: target.categoryIds || [] } },
      { tags: { $in: target.tags || [] } },
    ],
  })
    .sort({ upvoteCount: -1, featured: -1 })
    .limit(4)
    .populate('categoryIds', 'name slug')
    .lean();

  res.json({ success: true, items: similar });
});

export const compareApps = asyncHandler(async (req, res) => {
  const raw = String(req.query.slugs || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 4);

  if (raw.length === 0) {
    return res.json({ success: true, items: [] });
  }

  const items = await Application.find({ slug: { $in: raw }, published: true })
    .populate('categoryIds', 'name slug')
    .lean();

  res.json({ success: true, items });
});

export const createApp = asyncHandler(async (req, res) => {
  const data = req.body;
  const slug = data.slug ? slugify(data.slug) : slugify(data.name);
  const officialWebsite = validateSafeHttpUrl(data.officialWebsite, { allowEmpty: false });
  const normalizedWebsite = normalizeUrlForDedup(officialWebsite);

  const duplicateChecks = [{ slug }, { normalizedWebsite }];
  const parsedGhForDup = data.githubUrl ? parseGitHubRepoUrl(data.githubUrl) : null;
  if (parsedGhForDup?.url) {
    duplicateChecks.push({ githubUrl: parsedGhForDup.url });
  }

  const duplicate = await Application.findOne({ $or: duplicateChecks });
  if (duplicate) {
    throw new AppError(
      'An application with this name, website, or GitHub URL already exists',
      409,
      'DUPLICATE_APP'
    );
  }

  let githubData = null;
  let repositoryOwner = '';
  let repositoryName = '';
  let licenseVerified = Boolean(data.licenseVerified);
  let license = data.license || '';

  if (data.githubUrl) {
    const parsed = parseGitHubRepoUrl(data.githubUrl);
    if (parsed) {
      repositoryOwner = parsed.owner;
      repositoryName = parsed.repo;
      const gh = await fetchGitHubRepoMetadata(parsed.url);
      if (gh.ok) {
        githubData = gh.metadata;
        if (gh.licenseVerified) {
          license = gh.license;
          licenseVerified = true;
        }
      }
    }
  }

  const app = await Application.create({
    ...data,
    slug,
    officialWebsite,
    normalizedWebsite,
    logo: validateSafeHttpUrl(data.logo),
    downloadUrl: validateSafeHttpUrl(data.downloadUrl),
    githubUrl: validateSafeHttpUrl(data.githubUrl),
    isOpenSource:
      typeof data.isOpenSource === 'boolean'
        ? data.isOpenSource
        : data.applicationType === 'Open Source',
    repositoryOwner,
    repositoryName,
    license,
    licenseVerified,
    githubMetadata: githubData,
    submittedBy: req.user._id,
    lastVerifiedAt: new Date(),
  });

  res.status(201).json({ success: true, item: app });
});

export const updateApp = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if (updates.officialWebsite) {
    updates.officialWebsite = validateSafeHttpUrl(updates.officialWebsite, { allowEmpty: false });
    updates.normalizedWebsite = normalizeUrlForDedup(updates.officialWebsite);
  }
  if (updates.downloadUrl !== undefined) {
    updates.downloadUrl = validateSafeHttpUrl(updates.downloadUrl);
  }
  if (updates.githubUrl !== undefined) {
    updates.githubUrl = validateSafeHttpUrl(updates.githubUrl);
    const parsed = parseGitHubRepoUrl(updates.githubUrl);
    updates.repositoryOwner = parsed?.owner || '';
    updates.repositoryName = parsed?.repo || '';
  }

  const app = await Application.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true });
  if (!app) {
    throw new AppError('Application not found', 404, 'APP_NOT_FOUND');
  }

  res.json({ success: true, item: app });
});

export const deleteApp = asyncHandler(async (req, res) => {
  const app = await Application.findByIdAndDelete(req.params.id);
  if (!app) {
    throw new AppError('Application not found', 404, 'APP_NOT_FOUND');
  }

  await Promise.all([
    Bookmark.deleteMany({ application: app._id }),
    Upvote.deleteMany({ application: app._id }),
  ]);

  res.json({ success: true, message: 'Application deleted' });
});

export const toggleUpvote = asyncHandler(async (req, res) => {
  const appId = req.params.id;
  const app = await Application.findById(appId).select('_id upvoteCount');
  if (!app) {
    throw new AppError('Application not found', 404, 'APP_NOT_FOUND');
  }

  const existing = await Upvote.findOneAndDelete({ user: req.user._id, application: appId });
  let upvoted = false;

  if (!existing) {
    await Upvote.create({ user: req.user._id, application: appId });
    upvoted = true;
  }

  const count = await Upvote.countDocuments({ application: appId });
  await Application.findByIdAndUpdate(appId, { $set: { upvoteCount: count } });

  res.json({ success: true, upvoted, upvoteCount: count });
});

export const toggleBookmark = asyncHandler(async (req, res) => {
  const appId = req.params.id;
  const app = await Application.findById(appId).select('_id bookmarkCount');
  if (!app) {
    throw new AppError('Application not found', 404, 'APP_NOT_FOUND');
  }

  const existing = await Bookmark.findOneAndDelete({ user: req.user._id, application: appId });
  let bookmarked = false;

  if (!existing) {
    await Bookmark.create({ user: req.user._id, application: appId });
    bookmarked = true;
  }

  const count = await Bookmark.countDocuments({ application: appId });
  await Application.findByIdAndUpdate(appId, { $set: { bookmarkCount: count } });

  res.json({ success: true, bookmarked, bookmarkCount: count });
});
