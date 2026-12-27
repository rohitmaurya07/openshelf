import { z } from 'zod';

const PLATFORMS = [
  'Web',
  'Windows',
  'macOS',
  'Linux',
  'Android',
  'iOS',
  'Browser Extension',
  'CLI',
];

const PRICING_MODELS = ['Free', 'Freemium', 'Paid'];
const APP_TYPES = ['Open Source', 'Free', 'Freemium', 'Paid', 'Experimental', 'Indie'];
const HOSTING_MODELS = ['Cloud', 'Self-Hosted', 'Local / Desktop', 'Hybrid'];

export const createAppSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().toLowerCase().max(100).optional(),
  tagline: z.string().trim().min(5).max(160),
  description: z.string().trim().min(15).max(600),
  detailedDescription: z.string().trim().max(5000).optional(),
  logo: z.string().trim().max(500).optional(),
  screenshots: z.array(z.string().trim().max(500)).max(8).optional(),
  demoVideoUrl: z.string().trim().max(500).optional(),
  officialWebsite: z.string().trim().url(),
  downloadUrl: z.string().trim().max(500).optional(),
  githubUrl: z.string().trim().max(500).optional(),
  publisherName: z.string().trim().max(100).optional(),
  categoryIds: z.array(z.string().trim()).min(1),
  tags: z.array(z.string().trim().toLowerCase()).max(12).optional(),
  pricingModel: z.enum(PRICING_MODELS),
  applicationType: z.enum(APP_TYPES),
  platforms: z.array(z.enum(PLATFORMS)).min(1),
  hostingModel: z.enum(HOSTING_MODELS).optional(),
  isOpenSource: z.boolean().optional(),
  license: z.string().trim().max(80).optional(),
  licenseVerified: z.boolean().optional(),
  featured: z.boolean().optional(),
  editorPick: z.boolean().optional(),
  hiddenGem: z.boolean().optional(),
  hiddenGemReason: z.string().trim().max(300).optional(),
  published: z.boolean().optional(),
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
