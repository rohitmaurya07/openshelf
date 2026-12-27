import { AppError } from './AppError.js';

export function validateSafeHttpUrl(rawUrl, { allowEmpty = true } = {}) {
  if (!rawUrl || !String(rawUrl).trim()) {
    if (allowEmpty) return '';
    throw new AppError('URL is required', 400, 'INVALID_URL');
  }

  let parsed;
  try {
    parsed = new URL(String(rawUrl).trim());
  } catch {
    throw new AppError('Please provide a valid URL', 400, 'INVALID_URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new AppError('Only http and https URLs are allowed', 400, 'INVALID_URL_PROTOCOL');
  }

  return parsed.toString();
}

export function normalizeUrlForDedup(rawUrl) {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(String(rawUrl).trim());
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    const pathname = parsed.pathname.replace(/\/+$/, '').toLowerCase();
    return `${host}${pathname}`;
  } catch {
    return String(rawUrl).trim().toLowerCase();
  }
}

export function parseGitHubRepoUrl(rawUrl) {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(String(rawUrl).trim());
    if (!/^(www\.)?github\.com$/i.test(parsed.hostname)) {
      return null;
    }
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length < 2) return null;
    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, '');
    return { owner, repo, url: `https://github.com/${owner}/${repo}` };
  } catch {
    return null;
  }
}
