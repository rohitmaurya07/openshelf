import mongoose from 'mongoose';

const githubMetadataSchema = new mongoose.Schema(
  {
    name: String,
    description: String,
    stars: { type: Number, default: 0 },
    forks: { type: Number, default: 0 },
    openIssues: { type: Number, default: 0 },
    language: String,
    license: String,
    pushedAt: Date,
    htmlUrl: String,
    archived: { type: Boolean, default: false },
    refreshedAt: Date,
  },
  { _id: false }
);

const latestReleaseSchema = new mongoose.Schema(
  {
    tagName: { type: String, default: '' },
    name: { type: String, default: '' },
    publishedAt: { type: Date, default: null },
    url: { type: String, default: '' },
  },
  { _id: false }
);

const techStackSchema = new mongoose.Schema(
  {
    languages: [{ type: String }],
    primaryLanguage: { type: String, default: '' },
    usesRust: { type: Boolean, default: false },
    isPrimaryRust: { type: Boolean, default: false },
    frontend: [{ type: String }],
    backend: [{ type: String }],
    frameworks: [{ type: String }],
    databases: [{ type: String }],
  },
  { _id: false }
);

const editorialSchema = new mongoose.Schema(
  {
    whyRecommend: { type: String, default: '' },
    whatInteresting: { type: String, default: '' },
    advantages: [{ type: String }],
    limitations: [{ type: String }],
    bestSuitedFor: [{ type: String }],
    alternatives: [{ type: String }],
    editorNotes: { type: String, default: '' },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    tagline: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 600,
    },
    detailedDescription: {
      type: String,
      default: '',
      maxlength: 5000,
    },
    logo: {
      type: String,
      default: '',
    },
    screenshots: [{ type: String }],
    demoVideoUrl: {
      type: String,
      default: '',
    },
    officialWebsite: {
      type: String,
      required: true,
      trim: true,
    },
    normalizedWebsite: {
      type: String,
      index: true,
    },
    documentationUrl: {
      type: String,
      default: '',
    },
    downloadUrl: {
      type: String,
      default: '',
    },
    githubUrl: {
      type: String,
      default: '',
    },
    repositoryOwner: {
      type: String,
      default: '',
    },
    repositoryName: {
      type: String,
      default: '',
    },
    publisherName: {
      type: String,
      default: '',
      trim: true,
    },
    categoryIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
      },
    ],
    tags: [{ type: String, trim: true, lowercase: true }],
    pricingModel: {
      type: String,
      enum: ['Free', 'Freemium', 'Paid', 'Free Trial', 'Donation Supported'],
      required: true,
    },
    applicationType: {
      type: String,
      enum: ['Open Source', 'Free', 'Freemium', 'Paid', 'Experimental', 'Indie'],
      required: true,
    },
    applicationTypes: [{ type: String, trim: true }],
    licensingModel: {
      type: String,
      enum: ['Open Source', 'Source Available', 'Proprietary', 'Public Domain', ''],
      default: '',
    },
    maturity: {
      type: String,
      enum: ['alpha', 'beta', 'stable', ''],
      default: '',
    },
    platforms: [
      {
        type: String,
        enum: [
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
        ],
      },
    ],
    hostingModel: {
      type: String,
      enum: ['Cloud', 'Self-Hosted', 'Local / Desktop', 'Hybrid'],
      default: 'Local / Desktop',
    },
    isOpenSource: {
      type: Boolean,
      default: false,
    },
    license: {
      type: String,
      default: '',
    },
    licenseVerified: {
      type: Boolean,
      default: false,
    },
    githubMetadata: {
      type: githubMetadataSchema,
      default: null,
    },
    latestRelease: {
      type: latestReleaseSchema,
      default: null,
    },
    techStack: {
      type: techStackSchema,
      default: () => ({}),
    },
    verificationStatus: {
      type: String,
      enum: ['verified', 'pending', 'unresolved'],
      default: 'verified',
    },
    manuallyVerifiedFields: [{ type: String }],
    editorial: {
      type: editorialSchema,
      default: () => ({}),
    },
    featured: {
      type: Boolean,
      default: false,
    },
    featuredScheduleAt: {
      type: Date,
      default: null,
    },
    editorPick: {
      type: Boolean,
      default: false,
    },
    hiddenGem: {
      type: Boolean,
      default: false,
    },
    hiddenGemReason: {
      type: String,
      default: '',
      maxlength: 300,
    },
    published: {
      type: Boolean,
      default: true,
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    upvoteCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    bookmarkCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    viewsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastVerifiedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

applicationSchema.index(
  {
    name: 'text',
    tagline: 'text',
    description: 'text',
    tags: 'text',
    publisherName: 'text',
    'editorial.bestSuitedFor': 'text',
  },
  {
    weights: {
      name: 10,
      tags: 6,
      tagline: 5,
      publisherName: 4,
      description: 2,
      'editorial.bestSuitedFor': 2,
    },
  }
);

applicationSchema.index({ published: 1, featured: 1, createdAt: -1 });
applicationSchema.index({ published: 1, isOpenSource: 1, upvoteCount: -1 });
applicationSchema.index({ published: 1, hiddenGem: 1, createdAt: -1 });
applicationSchema.index({ published: 1, categoryIds: 1, upvoteCount: -1 });
applicationSchema.index({ published: 1, pricingModel: 1, platforms: 1 });

export const Application = mongoose.model('Application', applicationSchema);
