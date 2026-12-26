import mongoose from 'mongoose';

const topicSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
      trim: true,
    },
    questions: {
      type: [{ type: String, trim: true }],
      default: undefined,
      validate: {
        validator: (questions) => (
          questions === undefined
          || (questions.length === 3 && new Set(questions).size === questions.length)
        ),
        message: 'A topic must have exactly three unique research questions.',
      },
    },
    track: {
      type: String,
      required: true,
      enum: ['placement_hr', 'tech_60s', 'abstract', 'research'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

topicSchema.index({ track: 1, isActive: 1 });

export default mongoose.model('Topic', topicSchema);
