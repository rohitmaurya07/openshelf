import crypto from 'crypto';
import { Submission } from '../models/Submission.js';
import { Application } from '../models/Application.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/sanitize.js';
import { normalizeUrlForDedup, parseGitHubRepoUrl, validateSafeHttpUrl } from '../utils/url.js';
import { fetchGitHubRepoMetadata } from '../services/githubService.js';

export const createSubmission = asyncHandler(async (req, res) => {
  const data = req.body;
  const officialWebsite = validateSafeHttpUrl(data.officialWebsite, { allowEmpty: false });
  const normalizedWebsite = normalizeUrlForDedup(officialWebsite);

  const [existingApp, pendingSub] = await Promise.all([
    Application.findOne({ normalizedWebsite }).select('_id name slug').lean(),
    Submission.findOne({ normalizedWebsite, status: 'pending' }).select('_id').lean(),
  ]);

  if (existingApp) {
    throw new AppError(
      `${existingApp.name} is already listed on OpenShelf`,
      409,
      'DUPLICATE_APPLICATION'
    );
  }
  if (pendingSub) {
    throw new AppError(
      'This application already has a pending submission under review',
      409,
      'DUPLICATE_SUBMISSION'
    );
  }

  const submission = await Submission.create({
    applicationData: {
      name: data.name,
      tagline: data.tagline || data.description.slice(0, 120),
      officialWebsite,
      description: data.description,
      logo: validateSafeHttpUrl(data.logo),
      categoryIds: data.categoryIds,
      pricingModel: data.pricingModel,
      applicationType: data.applicationType || 'Indie',
      platforms: data.platforms,
      githubUrl: validateSafeHttpUrl(data.githubUrl),
      license: data.license || '',
      reason: data.reason,
      tags: data.tags || [],
    },
    normalizedWebsite,
    submittedBy: req.user._id,
  });

  res.status(201).json({ success: true, item: submission });
});

export const getMySubmissions = asyncHandler(async (req, res) => {
  const items = await Submission.find({ submittedBy: req.user._id })
    .sort({ createdAt: -1 })
    .populate('approvedAppId', 'name slug')
    .lean();

  res.json({ success: true, items });
});

export const listAdminSubmissions = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

  const [items, total] = await Promise.all([
    Submission.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('submittedBy', 'name username email')
      .populate('applicationData.categoryIds', 'name slug')
      .lean(),
    Submission.countDocuments(filter),
  ]);

  res.json({
    success: true,
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const reviewSubmission = asyncHandler(async (req, res) => {
  const { status, moderationNotes } = req.body;
  const submission = await Submission.findById(req.params.id);

  if (!submission) {
    throw new AppError('Submission not found', 404, 'SUBMISSION_NOT_FOUND');
  }

  submission.status = status;
  submission.moderationNotes = moderationNotes || '';
  submission.reviewedBy = req.user._id;
  submission.reviewedAt = new Date();

  if (status === 'approved' && !submission.approvedAppId) {
    const appData = submission.applicationData;
    let slug = slugify(appData.name) || `app-${crypto.randomBytes(3).toString('hex')}`;
    const slugExists = await Application.findOne({ slug }).select('_id').lean();
    if (slugExists) {
      slug = `${slug}-${crypto.randomBytes(2).toString('hex')}`;
    }

    let githubMetadata = null;
    let repositoryOwner = '';
    let repositoryName = '';
    let license = appData.license || '';
    let licenseVerified = false;
    let isOpenSource = appData.applicationType === 'Open Source';

    if (appData.githubUrl) {
      const parsed = parseGitHubRepoUrl(appData.githubUrl);
      if (parsed) {
        repositoryOwner = parsed.owner;
        repositoryName = parsed.repo;
        const gh = await fetchGitHubRepoMetadata(parsed.url);
        if (gh.ok) {
          githubMetadata = gh.metadata;
          if (gh.licenseVerified) {
            license = gh.license;
            licenseVerified = true;
            isOpenSource = true;
          }
        }
      }
    }

    const createdApp = await Application.create({
      name: appData.name,
      slug,
      tagline: appData.tagline || appData.description.slice(0, 120),
      description: appData.description,
      detailedDescription: appData.description,
      logo: appData.logo || '',
      officialWebsite: appData.officialWebsite,
      normalizedWebsite: submission.normalizedWebsite,
      githubUrl: appData.githubUrl || '',
      repositoryOwner,
      repositoryName,
      categoryIds: appData.categoryIds || [],
      tags: appData.tags || [],
      pricingModel: appData.pricingModel,
      applicationType: appData.applicationType || 'Indie',
      platforms: appData.platforms || [],
      isOpenSource,
      license,
      licenseVerified,
      githubMetadata,
      editorial: {
        whyRecommend: appData.reason,
      },
      published: true,
      submittedBy: submission.submittedBy,
      lastVerifiedAt: new Date(),
    });

    submission.approvedAppId = createdApp._id;
  }

  await submission.save();
  res.json({ success: true, item: submission });
});
