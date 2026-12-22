import mongoose from 'mongoose';

const attemptSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    track: {
      type: String,
      required: true,
      enum: ['placement_hr', 'tech_60s', 'abstract', 'research'],
    },
    takeNumber: {
      type: Number,
      required: true,
      enum: [1, 2],
    },
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      required: true,
    },
    topicText: {
      type: String,
      required: true,
      trim: true,
    },
    istDate: {
      type: String,
      required: true,
    },
    notes: {
      type: [String],
      required: true,
      validate: {
        validator: (notes) => notes.length <= 4,
        message: 'An attempt can have no more than four notes.',
      },
    },
    speakingDurationSec: {
      type: Number,
      required: true,
      min: 1,
    },
    cloudinaryPublicId: {
      type: String,
      required: true,
    },
    bytes: {
      type: Number,
      required: true,
      min: 1,
    },
    mimeType: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['uploaded', 'analyzed'],
      default: 'uploaded',
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false },
);

attemptSchema.index({ cloudinaryPublicId: 1 }, { unique: true });

export default mongoose.model('Attempt', attemptSchema);
