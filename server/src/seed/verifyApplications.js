import axios from 'axios';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Application } from '../models/Application.js';
import { fetchGitHubRepoMetadata } from '../services/githubService.js';

async function fetchLanguagesAndRelease(owner, repo) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'OpenShelf-Verify/1.0',
  };
  if (env.githubToken) {
    headers.Authorization = `Bearer ${env.githubToken}`;
  }

  const [langRes, relRes] = await Promise.allSettled([
    axios.get(`https://api.github.com/repos/${owner}/${repo}/languages`, { headers, timeout: 6000 }),
    axios.get(`https://api.github.com/repos/${owner}/${repo}/releases/latest`, { headers, timeout: 6000 }),
  ]);

  const languages =
    langRes.status === 'fulfilled' && langRes.value.data
      ? Object.keys(langRes.value.data).slice(0, 6)
      : null;

  const latestRelease =
    relRes.status === 'fulfilled' && relRes.value.data
      ? {
          tagName: relRes.value.data.tag_name || '',
          name: relRes.value.data.name || '',
          publishedAt: relRes.value.data.published_at ? new Date(relRes.value.data.published_at) : null,
          url: relRes.value.data.html_url || '',
        }
      : null;

  return { languages, latestRelease };
}

export async function verifyApplications({ closeConnection = true, limit = 100 } = {}) {
  await connectDB();

  const apps = await Application.find({ githubUrl: { $ne: '' } }).limit(limit);
  let verified = 0;
  const failures = [];

  for (const app of apps) {
    const gh = await fetchGitHubRepoMetadata(app.githubUrl);
    if (!gh.ok) {
      failures.push({ slug: app.slug, githubUrl: app.githubUrl, reason: gh.reason });
      if (gh.reason === 'RATE_LIMITED') break;
      continue;
    }

    const locked = new Set(app.manuallyVerifiedFields || []);
    app.repositoryOwner = gh.owner;
    app.repositoryName = gh.repo;
    app.githubMetadata = gh.metadata;
    app.lastVerifiedAt = new Date();

    if (!locked.has('license') && gh.licenseVerified) {
      app.license = gh.license;
      app.licenseVerified = true;
    }

    const extra = await fetchLanguagesAndRelease(gh.owner, gh.repo);
    if (extra.latestRelease) {
      app.latestRelease = extra.latestRelease;
    }
    if (!locked.has('techStack') && extra.languages && extra.languages.length > 0) {
      const usesRust = extra.languages.includes('Rust');
      const isPrimaryRust = extra.languages[0] === 'Rust';
      app.techStack = {
        ...(app.techStack?.toObject ? app.techStack.toObject() : app.techStack),
        languages: extra.languages,
        primaryLanguage: extra.languages[0] || '',
        usesRust,
        isPrimaryRust,
      };
    }

    await app.save();
    verified += 1;
  }

  if (failures.length > 0) {
    console.warn('Repository lookup failures:', failures);
  }

  if (closeConnection) {
    await disconnectDB();
  }

  return { checked: apps.length, verified, failures };
}

if (process.argv[1] && process.argv[1].endsWith('verifyApplications.js')) {
  verifyApplications({ closeConnection: true })
    .then((res) => {
      console.log('OpenShelf verify:applications completed:', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('verify:applications failed:', err);
      process.exit(1);
    });
}
