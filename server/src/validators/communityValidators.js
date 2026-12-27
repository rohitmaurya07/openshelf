import { z } from 'zod';

export const createSubmissionSchema = z.object({
  name: z.string().trim().min(2).max(100),
  tagline: z.string().trim().max(160).optional(),
  officialWebsite: z.string().trim().url(),
  description: z.string().trim().min(20).max(1000),
  logo: z.string().trim().max(500).optional(),
  categoryIds: z.array(z.string().trim()).min(1),
  pricingModel: z.enum(['Free', 'Freemium', 'Paid']),
  applicationType: z
    .enum(['Open Source', 'Free', 'Freemium', 'Paid', 'Experimental', 'Indie'])
    .optional(),
  platforms: z
    .array(
      z.enum([
        'Web',
        'Windows',
        'macOS',
        'Linux',
        'Android',
        'iOS',
        'Browser Extension',
        'CLI',
      ])
    )
    .min(1),
  githubUrl: z.string().trim().max(500).optional(),
  license: z.string().trim().max(80).optional(),
  reason: z.string().trim().min(10).max(600),
  tags: z.array(z.string().trim().toLowerCase()).max(10).optional(),
});

export const reviewSubmissionSchema = z.object({
  status: z.enum(['approved', 'rejected', 'needs_changes']),
  moderationNotes: z.string().trim().max(1000).optional(),
});

export const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(120),
  content: z.string().trim().min(10).max(2000),
});

export const updateReviewSchema = createReviewSchema.partial();

export const createCollectionSchema = z.object({
  title: z.string().trim().min(3).max(100),
  description: z.string().trim().max(500).optional(),
  coverImage: z.string().trim().max(500).optional(),
  applications: z.array(z.string().trim()).max(100).optional(),
  visibility: z.enum(['public', 'private']).optional(),
});

export const updateCollectionSchema = createCollectionSchema.partial();

export const createReportSchema = z.object({
  targetType: z.enum(['application', 'review', 'collection']),
  targetId: z.string().trim().min(10),
  reason: z.string().trim().min(3).max(120),
  description: z.string().trim().max(1000).optional(),
});
