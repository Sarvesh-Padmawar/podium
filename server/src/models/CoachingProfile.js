import mongoose from 'mongoose';

const coachingProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    tagCounts: {
      type: Map,
      of: Number,
      default: {},
    },
    lastFocus: {
      type: String,
      trim: true,
      maxlength: 300,
      default: null,
    },
    strengths: {
      type: [String],
      default: [],
    },
    rollingAverages: {
      structure: { type: Number, default: 0 },
      content: { type: Number, default: 0 },
      delivery: { type: Number, default: 0 },
      sampleCount: { type: Number, default: 0 },
    },
  },
  { versionKey: false, timestamps: true },
);

export default mongoose.model('CoachingProfile', coachingProfileSchema);
