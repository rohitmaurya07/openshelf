import { Application } from '../models/Application.js';
import { fetchGitHubRepoMetadata } from '../services/githubService.js';

const SYNC_INTERVAL_MS = 12 * 60 * 60 * 1000; // 12 hours
const STALE_AFTER_MS = 24 * 60 * 60 * 1000; // 24 hours

export async function syncStaleGitHubRepos(limit = 5) {
  const cutoff = new Date(Date.now() - STALE_AFTER_MS);
  const candidates = await Application.find({
    published: true,
    githubUrl: { $ne: '' },
    $or: [
      { 'githubMetadata.refreshedAt': { $exists: false } },
      { 'githubMetadata.refreshedAt': null },
      { 'githubMetadata.refreshedAt': { $lt: cutoff } },
    ],
  })
    .limit(limit)
    .select('_id githubUrl license licenseVerified isOpenSource');

  let updated = 0;
  for (const app of candidates) {
    const res = await fetchGitHubRepoMetadata(app.githubUrl);
    if (!res.ok) {
      if (res.reason === 'RATE_LIMITED') break;
      continue;
    }
    await Application.findByIdAndUpdate(app._id, {
      $set: {
        repositoryOwner: res.owner,
        repositoryName: res.repo,
        githubMetadata: res.metadata,
        ...(res.licenseVerified
          ? { license: res.license, licenseVerified: true }
          : {}),
      },
    });
    updated += 1;
  }
  return updated;
}

export function startGitHubSyncJob() {
  const timer = setInterval(() => {
    syncStaleGitHubRepos(5).catch((err) => {
      console.error('[GitHub Sync Job]', err.message);
    });
  }, SYNC_INTERVAL_MS);

  if (typeof timer.unref === 'function') {
    timer.unref();
  }
  return timer;
}
