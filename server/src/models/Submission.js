import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema(
  {
    applicationData: {
      name: { type: String, required: true, trim: true, maxlength: 100 },
      tagline: { type: String, default: '', trim: true, maxlength: 160 },
      officialWebsite: { type: String, required: true, trim: true },
      description: { type: String, required: true, trim: true, maxlength: 1000 },
      logo: { type: String, default: '' },
      categoryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
      pricingModel: {
        type: String,
        enum: ['Free', 'Freemium', 'Paid'],
        required: true,
      },
      applicationType: {
        type: String,
        enum: ['Open Source', 'Free', 'Freemium', 'Paid', 'Experimental', 'Indie'],
        default: 'Indie',
      },
      platforms: [
        {
          type: String,
          enum: ['Web', 'Windows', 'macOS', 'Linux', 'Android', 'iOS', 'Browser Extension', 'CLI'],
        },
      ],
      githubUrl: { type: String, default: '' },
      license: { type: String, default: '' },
      reason: { type: String, required: true, trim: true, maxlength: 600 },
      tags: [{ type: String, trim: true, lowercase: true }],
    },
    normalizedWebsite: {
      type: String,
      index: true,
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'needs_changes'],
      default: 'pending',
    },
    moderationNotes: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    approvedAppId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      default: null,
    },
  },
  { timestamps: true }
);

submissionSchema.index({ status: 1, createdAt: -1 });
submissionSchema.index({ submittedBy: 1, createdAt: -1 });

export const Submission = mongoose.model('Submission', submissionSchema);
