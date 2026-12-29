import axios from 'axios';
import { env } from '../config/env.js';
import { Category } from '../models/Category.js';
import { Application } from '../models/Application.js';
import { fetchGitHubRepoMetadata } from './githubService.js';
import { normalizeUrlForDedup, parseGitHubRepoUrl, validateSafeHttpUrl } from '../utils/url.js';
import { slugify } from '../utils/sanitize.js';
import { aiResearchResultSchema } from '../validators/appValidators.js';

function getGitHubHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'OpenShelf-AI-Research/1.0',
  };
  if (env.githubToken) {
    headers.Authorization = `Bearer ${env.githubToken}`;
  }
  return headers;
}

function resolveRelativeUrl(candidateUrl, baseUrl) {
  if (!candidateUrl) return '';
  try {
    const resolved = new URL(candidateUrl.trim(), baseUrl).toString();
    return validateSafeHttpUrl(resolved);
  } catch {
    return '';
  }
}

function extractLogoFromHtml(html, baseUrl) {
  if (!html || !baseUrl) return '';

  // 1. Prefer apple-touch-icon (typically high-res square app icon)
  const appleTouchMatch =
    html.match(/<link[^>]+rel=["'][^"']*apple-touch-icon[^"']*["'][^>]+href=["']([^"']+)["']/i) ||
    html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["'][^"']*apple-touch-icon[^"']*["']/i);
  if (appleTouchMatch?.[1]) {
    const resolved = resolveRelativeUrl(appleTouchMatch[1], baseUrl);
    if (resolved) return resolved;
  }

  // 2. Standard <link rel="icon"> / shortcut icon
  const iconMatches = [
    ...html.matchAll(/<link[^>]+rel=["'][^"']*\bicon\b[^"']*["'][^>]+href=["']([^"']+)["']/gi),
    ...html.matchAll(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["'][^"']*\bicon\b[^"']*["']/gi),
  ];
  for (const match of iconMatches) {
    const resolved = resolveRelativeUrl(match[1], baseUrl);
    if (resolved) return resolved;
  }

  // 3. Fallback to og:image
  const ogImageMatch =
    html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
  if (ogImageMatch?.[1]) {
    const resolved = resolveRelativeUrl(ogImageMatch[1], baseUrl);
    if (resolved) return resolved;
  }

  return '';
}

function buildFaviconFallback(websiteUrl) {
  try {
    const host = new URL(websiteUrl).hostname.replace(/^www\./i, '');
    if (host && host !== 'github.com') {
      return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
    }
  } catch {
    // ignore
  }
  return '';
}

async function fetchWebsiteMeta(websiteUrl) {
  const safeUrl = validateSafeHttpUrl(websiteUrl);
  if (!safeUrl) return null;
  try {
    const res = await axios.get(safeUrl, {
      timeout: 5000,
      maxRedirects: 3,
      headers: { 'User-Agent': 'OpenShelf-AI-Research/1.0' },
      responseType: 'text',
    });
    const html = typeof res.data === 'string' ? res.data.slice(0, 60000) : '';
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const descMatch =
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
    const logoUrl = extractLogoFromHtml(html, safeUrl) || buildFaviconFallback(safeUrl);
    return {
      reachable: true,
      title: titleMatch ? titleMatch[1].trim() : '',
      description: descMatch ? descMatch[1].trim() : '',
      logoUrl,
    };
  } catch {
    return { reachable: false, title: '', description: '', logoUrl: buildFaviconFallback(safeUrl) };
  }
}

async function fetchGitHubExtras(owner, repo) {
  const headers = getGitHubHeaders();
  const [langRes, readmeRes] = await Promise.allSettled([
    axios.get(`https://api.github.com/repos/${owner}/${repo}/languages`, { headers, timeout: 5000 }),
    axios.get(`https://api.github.com/repos/${owner}/${repo}/readme`, {
      headers: { ...headers, Accept: 'application/vnd.github.raw+json' },
      timeout: 5000,
    }),
  ]);

  const languages =
    langRes.status === 'fulfilled' && langRes.value.data
      ? Object.keys(langRes.value.data).slice(0, 6)
      : [];

  const readmeSnippet =
    readmeRes.status === 'fulfilled' && typeof readmeRes.value.data === 'string'
      ? readmeRes.value.data.replace(/[#>*`\[\]]/g, ' ').replace(/\s+/g, ' ').slice(0, 1200)
      : '';

  return { languages, readmeSnippet };
}

export async function searchApplicationCandidates(query) {
  const q = String(query || '').trim();
  if (!q) return [];

  const candidates = [];
  const seen = new Set();

  // 1. Search GitHub repositories
  try {
    const ghRes = await axios.get('https://api.github.com/search/repositories', {
      params: { q, sort: 'stars', order: 'desc', per_page: 6 },
      headers: getGitHubHeaders(),
      timeout: 6000,
    });
    for (const repo of ghRes.data?.items || []) {
      const key = `gh:${repo.full_name.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const safeHomepage = validateSafeHttpUrl(repo.homepage) || '';
      const isOrg = repo.owner?.type === 'Organization';
      candidates.push({
        id: repo.full_name,
        name: repo.name,
        fullName: repo.full_name,
        description: repo.description || 'No description provided.',
        website: safeHomepage,
        githubUrl: repo.html_url,
        logo: safeHomepage
          ? buildFaviconFallback(safeHomepage)
          : isOrg && repo.owner?.avatar_url
          ? `${repo.owner.avatar_url}&s=128`
          : '',
        ownerType: repo.owner?.type || '',
        stars: repo.stargazers_count || 0,
        language: repo.language || '',
        license: repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION' ? repo.license.spdx_id : '',
        topics: (repo.topics || []).slice(0, 8),
        source: 'github',
      });
    }
  } catch {
    // Graceful fallback if GitHub search is unavailable/rate-limited
  }

  // 2. Supplement with DuckDuckGo Instant Answer for non-GitHub or commercial apps
  try {
    const ddgRes = await axios.get('https://api.duckduckgo.com/', {
      params: { q, format: 'json', no_html: 1, skip_disambig: 1 },
      timeout: 5000,
    });
    const data = ddgRes.data;
    if (data?.Heading && data?.AbstractURL) {
      const safeSite = validateSafeHttpUrl(data.AbstractURL);
      if (safeSite && !candidates.some((c) => c.website === safeSite)) {
        candidates.push({
          id: `web:${slugify(data.Heading)}`,
          name: data.Heading,
          fullName: data.Heading,
          description: data.AbstractText || 'Official web reference.',
          website: safeSite,
          githubUrl: '',
          logo: data.Image ? validateSafeHttpUrl(`https://duckduckgo.com${data.Image}`) : '',
          stars: 0,
          language: '',
          license: '',
          topics: [],
          source: 'web',
        });
      }
    }
  } catch {
    // Ignore web fallback errors
  }

  return candidates.slice(0, 8);
}

function resolveActiveProvider() {
  if (env.aiProvider === 'github-web') return 'github-web';
  if (env.aiProvider === 'gemini' && env.geminiApiKey) return 'gemini';
  if (env.aiProvider === 'openai' && env.openaiApiKey) return 'openai';
  if (env.aiProvider === 'auto') {
    if (env.geminiApiKey) return 'gemini';
    if (env.openaiApiKey) return 'openai';
  }
  return 'github-web';
}

async function callConfiguredLlmProvider(provider, prompt) {
  if (provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      env.geminiModel
    )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
    const res = await axios.post(
      url,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
      },
      { timeout: 15000 }
    );
    const text = res.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return JSON.parse(text);
  }

  if (provider === 'openai') {
    const res = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: env.openaiModel,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are a factual software directory researcher. Never invent URLs, GitHub repositories, features, or technologies. Return strictly valid JSON.',
          },
          { role: 'user', content: prompt },
        ],
      },
      {
        headers: { Authorization: `Bearer ${env.openaiApiKey}` },
        timeout: 15000,
      }
    );
    const text = res.data?.choices?.[0]?.message?.content || '';
    return JSON.parse(text);
  }

  return null;
}

function matchCategory(suggestedCategory, categories) {
  if (!categories.length) return { name: 'Developer Tools', _id: '' };
  const target = String(suggestedCategory || '').trim().toLowerCase();
  const exact = categories.find(
    (c) => c.name.toLowerCase() === target || c.slug.toLowerCase() === target
  );
  if (exact) return exact;
  const partial = categories.find(
    (c) =>
      target &&
      (c.name.toLowerCase().includes(target) || target.includes(c.name.toLowerCase()))
  );
  return partial || categories[0];
}

export async function researchApplicationDetails({ query, candidate }) {
  const appName = String(candidate?.name || query || '').trim();
  const categories = await Category.find().sort({ order: 1, name: 1 }).lean();

  let selected = candidate || null;
  if (!selected) {
    const candidates = await searchApplicationCandidates(appName);
    selected = candidates[0] || null;
  }

  const sources = [];
  let githubUrl = validateSafeHttpUrl(selected?.githubUrl) || '';
  let website = validateSafeHttpUrl(selected?.website) || '';
  let logo = '';
  let license = selected?.license || '';
  let languages = selected?.language ? [selected.language] : [];
  let readmeSnippet = '';
  let githubVerified = false;

  if (githubUrl) {
    const gh = await fetchGitHubRepoMetadata(githubUrl);
    if (gh.ok) {
      githubVerified = true;
      githubUrl = gh.metadata.htmlUrl || githubUrl;
      if (gh.licenseVerified && gh.license) license = gh.license;
      const extras = await fetchGitHubExtras(gh.owner, gh.repo);
      if (extras.languages.length > 0) languages = extras.languages;
      readmeSnippet = extras.readmeSnippet;
      sources.push({ label: 'GitHub Repository', url: githubUrl, verified: true });
    }
  }

  let websiteMeta = null;
  if (website) {
    websiteMeta = await fetchWebsiteMeta(website);
    if (websiteMeta?.reachable) {
      sources.push({ label: 'Official Website', url: website, verified: true });
    }
    if (websiteMeta?.logoUrl) {
      logo = websiteMeta.logoUrl;
    }
  }

  if (!logo && selected?.ownerType === 'Organization' && selected?.logo) {
    logo = validateSafeHttpUrl(selected.logo) || '';
  }

  const provider = resolveActiveProvider();
  let llmJson = null;

  if (provider !== 'github-web') {
    const categoryNames = categories.map((c) => c.name).join(', ');
    const prompt = `Research the software application "${appName}" using ONLY verified facts below.
Verified facts:
- Name: ${selected?.name || appName}
- Official Website: ${website || 'Not found'}
- Website Title/Meta: ${websiteMeta?.title || ''} ${websiteMeta?.description || ''}
- GitHub URL: ${githubUrl || 'Not found'}
- GitHub Description: ${selected?.description || ''}
- GitHub Languages: ${languages.join(', ') || 'Not found'}
- GitHub Topics: ${(selected?.topics || []).join(', ')}
- License: ${license || 'Not found'}
- README Excerpt: ${readmeSnippet || 'Not available'}
- Available Categories: ${categoryNames}

Return a single JSON object with keys:
name (string),
tagline (string, max 140 chars),
description (string, 20-400 chars),
detailedDescription (string),
website (valid URL or "Not found"),
github (valid URL or "Not found"),
logo (valid URL or ""),
category (one of the Available Categories),
features (array of 2-6 concise feature strings),
useCases (array of 2-5 concise use case strings),
technologies (array of verified technologies/languages),
tags (array of 3-8 lowercase tags),
openSource (boolean),
license (string or "Not found").

Rules: Never invent URLs or GitHub repos. If unknown, use "Not found".`;

    try {
      llmJson = await callConfiguredLlmProvider(provider, prompt);
    } catch {
      llmJson = null;
    }
  }

  const rawWebsite =
    validateSafeHttpUrl(llmJson?.website) || website || (githubVerified ? githubUrl : 'Not found');
  const rawGithub = validateSafeHttpUrl(llmJson?.github) || githubUrl || 'Not found';
  const matchedCat = matchCategory(llmJson?.category, categories);

  const fallbackDesc =
    selected?.description ||
    websiteMeta?.description ||
    `${appName} software application.`;

  const structured = {
    name: String(llmJson?.name || selected?.name || appName).trim(),
    tagline: String(llmJson?.tagline || fallbackDesc).slice(0, 155).trim(),
    description: String(llmJson?.description || fallbackDesc).slice(0, 580).trim(),
    detailedDescription: String(llmJson?.detailedDescription || readmeSnippet || '').slice(0, 4000).trim(),
    website: rawWebsite,
    github: rawGithub,
    logo: validateSafeHttpUrl(llmJson?.logo) || logo || '',
    category: matchedCat.name,
    categoryIds: matchedCat._id ? [String(matchedCat._id)] : [],
    features:
      Array.isArray(llmJson?.features) && llmJson.features.length > 0
        ? llmJson.features.slice(0, 8)
        : (selected?.topics || []).slice(0, 4),
    useCases:
      Array.isArray(llmJson?.useCases) && llmJson.useCases.length > 0
        ? llmJson.useCases.slice(0, 6)
        : [],
    technologies:
      Array.isArray(llmJson?.technologies) && llmJson.technologies.length > 0
        ? llmJson.technologies.slice(0, 8)
        : languages,
    tags:
      Array.isArray(llmJson?.tags) && llmJson.tags.length > 0
        ? llmJson.tags.map((t) => String(t).toLowerCase()).slice(0, 10)
        : (selected?.topics || []).map((t) => String(t).toLowerCase()).slice(0, 8),
    openSource:
      typeof llmJson?.openSource === 'boolean' ? llmJson.openSource : Boolean(githubVerified),
    license: String(llmJson?.license || license || 'Not found').trim(),
    sources,
    verified: Boolean(githubVerified || websiteMeta?.reachable),
    verificationDetails: {
      websiteVerified: Boolean(websiteMeta?.reachable),
      githubVerified,
      aiEnhanced: Boolean(llmJson),
      provider: llmJson ? provider : 'github-web',
    },
  };

  // Validate with Zod before returning
  const validated = aiResearchResultSchema.parse(structured);

  // Check for duplicates by normalized name/slug, normalizedWebsite, or githubUrl
  const dupConditions = [{ slug: slugify(validated.name) }];
  if (validated.website && validated.website !== 'Not found') {
    const normSite = normalizeUrlForDedup(validated.website);
    if (normSite) dupConditions.push({ normalizedWebsite: normSite });
  }
  if (validated.github && validated.github !== 'Not found') {
    const parsedGh = parseGitHubRepoUrl(validated.github);
    if (parsedGh?.url) dupConditions.push({ githubUrl: parsedGh.url });
  }

  const existingApp = await Application.findOne({ $or: dupConditions })
    .select('_id name slug officialWebsite githubUrl')
    .lean();

  return {
    ...validated,
    duplicate: {
      exists: Boolean(existingApp),
      existingApp: existingApp || null,
    },
  };
}
