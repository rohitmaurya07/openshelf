import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Application } from '../models/Application.js';
import { Collection } from '../models/Collection.js';
import { Bookmark } from '../models/Bookmark.js';
import { Upvote } from '../models/Upvote.js';
import { Review } from '../models/Review.js';
import { normalizeUrlForDedup } from '../utils/url.js';
import { APPS_SEED, CATEGORIES_SEED, COLLECTIONS_SEED } from './seedData.js';

function resolveAppLogo(app) {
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

export async function runSeed({ closeConnection = true } = {}) {
  await connectDB();

  // 1. Ensure editorial admin & demo community user exist (idempotent)
  const adminPasswordHash = await bcrypt.hash('Admin1234!', 10);
  const userPasswordHash = await bcrypt.hash('Reader1234!', 10);

  const adminUser = await User.findOneAndUpdate(
    { email: 'editor@openshelf.app' },
    {
      $setOnInsert: {
        name: 'OpenShelf Editorial',
        username: 'openshelf-editorial',
        email: 'editor@openshelf.app',
        passwordHash: adminPasswordHash,
        bio: 'Curators of thoughtful, verified software on OpenShelf.',
        role: 'admin',
        emailVerified: true,
      },
    },
    { upsert: true, new: true }
  );

  await User.findOneAndUpdate(
    { email: 'reader@openshelf.app' },
    {
      $setOnInsert: {
        name: 'Maya Lin',
        username: 'mayalin',
        email: 'reader@openshelf.app',
        passwordHash: userPasswordHash,
        bio: 'Design engineer exploring local-first and open-source tools.',
        role: 'user',
        emailVerified: true,
      },
    },
    { upsert: true, new: true }
  );

  // 2. Remove previously seeded/stale applications not in the 50-app catalog
  const targetSlugs = APPS_SEED.map((a) => a.slug);
  const removedApps = await Application.find({ slug: { $nin: targetSlugs } }).select('_id').lean();
  if (removedApps.length > 0) {
    const removedIds = removedApps.map((a) => a._id);
    await Promise.all([
      Application.deleteMany({ _id: { $in: removedIds } }),
      Bookmark.deleteMany({ application: { $in: removedIds } }),
      Upvote.deleteMany({ application: { $in: removedIds } }),
      Review.deleteMany({ application: { $in: removedIds } }),
    ]);
  }

  // 3. Upsert categories
  const categoryMap = new Map();
  for (const cat of CATEGORIES_SEED) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $set: cat },
      { upsert: true, new: true }
    );
    categoryMap.set(cat.slug, doc._id);
  }

  // 4. Upsert the 50 applications
  const appMap = new Map();
  const now = new Date();
  for (const app of APPS_SEED) {
    const categoryIds = (app.categories || [])
      .map((slug) => categoryMap.get(slug))
      .filter(Boolean);

    const payload = {
      name: app.name,
      slug: app.slug,
      tagline: app.tagline,
      description: app.description,
      detailedDescription: app.detailedDescription || app.description,
      logo: resolveAppLogo(app),
      screenshots: app.screenshots || [],
      officialWebsite: app.officialWebsite,
      normalizedWebsite: normalizeUrlForDedup(app.officialWebsite),
      downloadUrl: app.downloadUrl || '',
      githubUrl: app.githubUrl || '',
      repositoryOwner: app.repositoryOwner || '',
      repositoryName: app.repositoryName || '',
      publisherName: app.publisherName || '',
      categoryIds,
      tags: app.tags || [],
      pricingModel: app.pricingModel,
      applicationType: app.applicationType,
      platforms: app.platforms || [],
      hostingModel: app.hostingModel || 'Local / Desktop',
      isOpenSource: Boolean(app.isOpenSource),
      license: app.license || '',
      licenseVerified: Boolean(app.licenseVerified),
      editorial: app.editorial || {},
      featured: Boolean(app.featured),
      editorPick: Boolean(app.editorPick),
      hiddenGem: Boolean(app.hiddenGem),
      hiddenGemReason: app.hiddenGemReason || '',
      published: true,
      submittedBy: adminUser._id,
      lastVerifiedAt: now,
    };

    const doc = await Application.findOneAndUpdate(
      { slug: app.slug },
      { $set: payload },
      { upsert: true, new: true }
    );
    appMap.set(app.slug, doc._id);
  }

  // 5. Upsert curated collections
  for (const col of COLLECTIONS_SEED) {
    const applications = (col.appSlugs || [])
      .map((slug) => appMap.get(slug))
      .filter(Boolean);

    await Collection.findOneAndUpdate(
      { slug: col.slug },
      {
        $set: {
          title: col.title,
          slug: col.slug,
          description: col.description,
          applications,
          creator: adminUser._id,
          visibility: 'public',
          isEditorial: Boolean(col.isEditorial),
        },
      },
      { upsert: true, new: true }
    );
  }

  if (closeConnection) {
    await disconnectDB();
  }

  return {
    categories: categoryMap.size,
    applications: appMap.size,
    collections: COLLECTIONS_SEED.length,
    removedOldApps: removedApps.length,
  };
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  runSeed({ closeConnection: true })
    .then((summary) => {
      console.log('OpenShelf seed completed:', summary);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
