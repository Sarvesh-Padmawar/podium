import mongoose from 'mongoose';

const streakStateSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    currentStreak: {
      type: Number,
      min: 0,
      default: 0,
    },
    longestStreak: {
      type: Number,
      min: 0,
      default: 0,
    },
    lastPracticeDate: {
      type: String,
      default: null,
    },
    freezesHeld: {
      type: Number,
      min: 0,
      max: 2,
      default: 0,
    },
    freezeDatesUsed: {
      type: [String],
      default: [],
    },
    freezeProgress: {
      type: Number,
      min: 0,
      max: 4,
      default: 0,
    },
  },
  { versionKey: false },
);

export default mongoose.model('StreakState', streakStateSchema);
