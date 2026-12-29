import { z } from 'zod';

const PLATFORMS = [
  'Web',
  'Windows',
  'macOS',
  'Linux',
  'Android',
  'iOS',
  'Docker',
  'Self-Hosted',
  'Browser Extension',
  'CLI',
];

const PRICING_MODELS = ['Free', 'Freemium', 'Paid', 'Free Trial', 'Donation Supported'];
const APP_TYPES = ['Open Source', 'Free', 'Freemium', 'Paid', 'Experimental', 'Indie'];
const HOSTING_MODELS = ['Cloud', 'Self-Hosted', 'Local / Desktop', 'Hybrid'];

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((val) => val === '' || /^https?:\/\/.+/i.test(val), {
    message: 'Must be a valid http:// or https:// URL',
  })
  .optional();

export const createAppSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().toLowerCase().max(100).optional(),
  tagline: z.string().trim().min(5).max(160),
  description: z.string().trim().min(15).max(600),
  detailedDescription: z.string().trim().max(5000).optional(),
  logo: optionalUrl,
  screenshots: z.array(z.string().trim().max(500)).max(8).optional(),
  demoVideoUrl: optionalUrl,
  officialWebsite: z
    .string()
    .trim()
    .url()
    .refine((val) => /^https?:\/\/.+/i.test(val), {
      message: 'Official website must use http:// or https://',
    }),
  downloadUrl: optionalUrl,
  githubUrl: optionalUrl,
  publisherName: z.string().trim().max(100).optional(),
  categoryIds: z.array(z.string().trim()).min(1, 'Select at least one category'),
  tags: z.array(z.string().trim().toLowerCase()).max(12).optional(),
  pricingModel: z.enum(PRICING_MODELS).optional().default('Free'),
  applicationType: z.enum(APP_TYPES).optional().default('Open Source'),
  platforms: z.array(z.enum(PLATFORMS)).min(1).optional().default(['Web']),
  hostingModel: z.enum(HOSTING_MODELS).optional(),
  isOpenSource: z.boolean().optional(),
  license: z.string().trim().max(80).optional(),
  licenseVerified: z.boolean().optional(),
  featured: z.boolean().optional(),
  editorPick: z.boolean().optional(),
  hiddenGem: z.boolean().optional(),
  hiddenGemReason: z.string().trim().max(300).optional(),
  published: z.boolean().optional(),
  techStack: z
    .object({
      languages: z.array(z.string().trim()).optional(),
      primaryLanguage: z.string().trim().optional(),
      usesRust: z.boolean().optional(),
      isPrimaryRust: z.boolean().optional(),
      frontend: z.array(z.string().trim()).optional(),
      backend: z.array(z.string().trim()).optional(),
      frameworks: z.array(z.string().trim()).optional(),
      databases: z.array(z.string().trim()).optional(),
    })
    .optional(),
  editorial: z
    .object({
      whyRecommend: z.string().trim().max(500).optional(),
      whatInteresting: z.string().trim().max(500).optional(),
      advantages: z.array(z.string().trim()).optional(),
      limitations: z.array(z.string().trim()).optional(),
      bestSuitedFor: z.array(z.string().trim()).optional(),
      alternatives: z.array(z.string().trim()).optional(),
      editorNotes: z.string().trim().max(1000).optional(),
    })
    .optional(),
});

export const updateAppSchema = createAppSchema.partial();

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().toLowerCase().max(80).optional(),
  description: z.string().trim().max(400).optional(),
  icon: z.string().trim().max(60).optional(),
  coverImage: z.string().trim().max(500).optional(),
  featured: z.boolean().optional(),
  order: z.number().int().min(0).max(999).optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export const aiSearchSchema = z.object({
  query: z.string().trim().min(1, 'Application name is required').max(120),
});

export const aiResearchRequestSchema = z.object({
  query: z.string().trim().min(1).max(120),
  candidate: z
    .object({
      id: z.string().optional(),
      name: z.string().optional(),
      fullName: z.string().optional(),
      description: z.string().optional(),
      website: z.string().optional(),
      githubUrl: z.string().optional(),
      logo: z.string().optional(),
      ownerType: z.string().optional(),
      language: z.string().optional(),
      license: z.string().optional(),
      topics: z.array(z.string()).optional(),
      source: z.string().optional(),
    })
    .optional(),
});

export const aiResearchResultSchema = z.object({
  name: z.string().trim().min(1),
  tagline: z.string().trim().default(''),
  description: z.string().trim().default(''),
  detailedDescription: z.string().trim().default(''),
  website: z.string().trim().default('Not found'),
  github: z.string().trim().default('Not found'),
  logo: z.string().trim().default(''),
  category: z.string().trim().default(''),
  categoryIds: z.array(z.string()).default([]),
  features: z.array(z.string().trim()).default([]),
  useCases: z.array(z.string().trim()).default([]),
  technologies: z.array(z.string().trim()).default([]),
  tags: z.array(z.string().trim().toLowerCase()).default([]),
  openSource: z.boolean().default(false),
  license: z.string().trim().default('Not found'),
  sources: z
    .array(
      z.object({
        label: z.string(),
        url: z.string(),
        verified: z.boolean(),
      })
    )
    .default([]),
  verified: z.boolean().default(false),
  verificationDetails: z
    .object({
      websiteVerified: z.boolean(),
      githubVerified: z.boolean(),
      aiEnhanced: z.boolean(),
      provider: z.string(),
    })
    .optional(),
});
