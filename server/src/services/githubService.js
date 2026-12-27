import axios from 'axios';
import { env } from '../config/env.js';
import { parseGitHubRepoUrl } from '../utils/url.js';

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const repoCache = new Map();

export async function fetchGitHubRepoMetadata(githubUrl) {
  const parsed = parseGitHubRepoUrl(githubUrl);
  if (!parsed) {
    return { ok: false, reason: 'INVALID_GITHUB_URL' };
  }

  const cacheKey = `${parsed.owner}/${parsed.repo}`.toLowerCase();
  const cached = repoCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.value;
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'OpenShelf-Discovery/1.0',
  };
  if (env.githubToken) {
    headers.Authorization = `Bearer ${env.githubToken}`;
  }

  try {
    const response = await axios.get(
      `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`,
      { headers, timeout: 8000 }
    );

    const data = response.data;
    const spdx = data.license?.spdx_id && data.license.spdx_id !== 'NOASSERTION' ? data.license.spdx_id : '';
    const licenseVerified = Boolean(spdx);

    const metadata = {
      name: data.full_name || `${parsed.owner}/${parsed.repo}`,
      description: data.description || '',
      stars: typeof data.stargazers_count === 'number' ? data.stargazers_count : 0,
      forks: typeof data.forks_count === 'number' ? data.forks_count : 0,
      openIssues: typeof data.open_issues_count === 'number' ? data.open_issues_count : 0,
      language: data.language || '',
      license: spdx || data.license?.name || '',
      pushedAt: data.pushed_at ? new Date(data.pushed_at) : null,
      htmlUrl: data.html_url || parsed.url,
      archived: Boolean(data.archived),
      refreshedAt: new Date(),
    };

    const result = {
      ok: true,
      owner: parsed.owner,
      repo: parsed.repo,
      licenseVerified,
      license: spdx || '',
      metadata,
    };

    repoCache.set(cacheKey, { ts: Date.now(), value: result });
    return result;
  } catch (err) {
    const status = err.response?.status;
    if (status === 404) {
      return { ok: false, reason: 'REPO_NOT_FOUND' };
    }
    if (status === 403 || status === 429) {
      return { ok: false, reason: 'RATE_LIMITED' };
    }
    return { ok: false, reason: 'NETWORK_ERROR' };
  }
}
