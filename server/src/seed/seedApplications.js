import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Application } from '../models/Application.js';
import { normalizeUrlForDedup } from '../utils/url.js';
import { EXPANDED_CATEGORIES, EXISTING_RUST_UPDATES, EXPANDED_APPS } from './expandedAppsData.js';
import { runSeed } from './seed.js';

function resolveLogo(app) {
  if (app.logo) return app.logo;
  try {
    const parsed = new URL(app.officialWebsite);
    const host = parsed.hostname.replace(/^www\./i, '');
    if (host === 'github.com' && app.repositoryOwner) {
      return `https://github.com/${app.repositoryOwner}.png?size=128`;
    }
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
  } catch {
    return app.repositoryOwner ? `https://github.com/${app.repositoryOwner}.png?size=128` : '';
  }
}

export async function seedExpandedApplications({ closeConnection = true } = {}) {
  await connectDB();

  // Ensure base seed exists if DB is fresh, without deleting anything already added
  const existingCount = await Application.countDocuments();
  if (existingCount === 0) {
    await runSeed({ closeConnection: false });
  }

  const adminUser = await User.findOne({ role: 'admin' }).select('_id');

  // 1. Upsert new categories (preserving existing ones)
  let categoriesAddedOrUpdated = 0;
  for (const cat of EXPANDED_CATEGORIES) {
    await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true, new: true }
    );
    categoriesAddedOrUpdated += 1;
  }

  const allCategories = await Category.find().lean();
  const categoryMap = new Map(allCategories.map((c) => [c.slug, c._id]));

  // 2. Non-destructively enrich existing Rust apps with verified techStack metadata
  for (const [slug, meta] of Object.entries(EXISTING_RUST_UPDATES)) {
    const existing = await Application.findOne({ slug });
    if (!existing) continue;
    const locked = new Set(existing.manuallyVerifiedFields || []);
    const updates = {};
    if (!locked.has('techStack')) updates.techStack = meta.techStack;
    if (!locked.has('applicationTypes') && (!existing.applicationTypes || existing.applicationTypes.length === 0)) {
      updates.applicationTypes = meta.applicationTypes;
    }
    if (!locked.has('licensingModel') && !existing.licensingModel) {
      updates.licensingModel = meta.licensingModel;
    }
    if (Object.keys(updates).length > 0) {
      await Application.updateOne({ _id: existing._id }, { $set: updates });
    }
  }

  // 3. Upsert expanded applications non-destructively (preserving admin edits, bookmarks, upvotes, reviews)
  let newRecordsImported = 0;
  let existingRecordsPreserved = 0;
  const now = new Date();

  for (const app of EXPANDED_APPS) {
    const categoryIds = (app.categories || [])
      .map((slug) => categoryMap.get(slug))
      .filter(Boolean);

    const existing = await Application.findOne({ slug: app.slug });
    if (existing) {
      existingRecordsPreserved += 1;
      const locked = new Set(existing.manuallyVerifiedFields || []);
      const patch = {};
      if (!locked.has('techStack') && app.techStack) patch.techStack = app.techStack;
      if (!locked.has('applicationTypes') && app.applicationTypes) patch.applicationTypes = app.applicationTypes;
      if (!locked.has('licensingModel') && app.licensingModel) patch.licensingModel = app.licensingModel;
      if (!locked.has('maturity') && app.maturity) patch.maturity = app.maturity;
      if (!locked.has('categoryIds') && categoryIds.length > 0) {
        patch.categoryIds = Array.from(
          new Set([...(existing.categoryIds || []).map(String), ...categoryIds.map(String)])
        );
      }
      if (Object.keys(patch).length > 0) {
        await Application.updateOne({ _id: existing._id }, { $set: patch });
      }
      continue;
    }

    await Application.create({
      name: app.name,
      slug: app.slug,
      tagline: app.tagline,
      description: app.description,
      detailedDescription: app.detailedDescription || app.description,
      logo: resolveLogo(app),
      screenshots: app.screenshots || [],
      officialWebsite: app.officialWebsite,
      normalizedWebsite: normalizeUrlForDedup(app.officialWebsite),
      documentationUrl: app.documentationUrl || '',
      downloadUrl: app.downloadUrl || '',
      githubUrl: app.githubUrl || '',
      repositoryOwner: app.repositoryOwner || '',
      repositoryName: app.repositoryName || '',
      publisherName: app.publisherName || '',
      categoryIds,
      tags: app.tags || [],
      pricingModel: app.pricingModel,
      applicationType: app.applicationType,
      applicationTypes: app.applicationTypes || [],
      licensingModel: app.licensingModel || '',
      maturity: app.maturity || '',
      platforms: app.platforms || [],
      hostingModel: app.hostingModel || 'Local / Desktop',
      isOpenSource: Boolean(app.isOpenSource),
      license: app.license || '',
      licenseVerified: Boolean(app.licenseVerified),
      githubMetadata: app.githubMetadata || null,
      techStack: app.techStack || {},
      editorial: app.editorial || {},
      featured: Boolean(app.featured),
      editorPick: Boolean(app.editorPick),
      hiddenGem: Boolean(app.hiddenGem),
      hiddenGemReason: app.hiddenGemReason || '',
      published: app.published !== undefined ? app.published : true,
      verificationStatus: app.verificationStatus || 'verified',
      submittedBy: adminUser?._id || null,
      lastVerifiedAt: app.published === false ? null : now,
    });
    newRecordsImported += 1;
  }

  const [publishedCount, pendingCount, rustCount, totalCategories] = await Promise.all([
    Application.countDocuments({ published: true }),
    Application.countDocuments({ published: false }),
    Application.countDocuments({ published: true, 'techStack.usesRust': true }),
    Category.countDocuments(),
  ]);

  if (closeConnection) {
    await disconnectDB();
  }

  return {
    newRecordsImported,
    existingRecordsPreserved,
    publishedApplications: publishedCount,
    pendingVerification: pendingCount,
    rustApplicationsIdentified: rustCount,
    categoriesTotal: totalCategories,
    categoriesAddedOrUpdated,
  };
}

if (process.argv[1] && process.argv[1].endsWith('seedApplications.js')) {
  seedExpandedApplications({ closeConnection: true })
    .then((summary) => {
      console.log('OpenShelf seed:applications completed:', summary);
      process.exit(0);
    })
    .catch((err) => {
      console.error('seed:applications failed:', err);
      process.exit(1);
    });
}
