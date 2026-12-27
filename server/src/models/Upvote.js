import mongoose from 'mongoose';

const upvoteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

upvoteSchema.index({ user: 1, application: 1 }, { unique: true });

export const Upvote = mongoose.model('Upvote', upvoteSchema);
