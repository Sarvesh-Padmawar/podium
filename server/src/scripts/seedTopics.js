import 'dotenv/config';
import mongoose from 'mongoose';
import Topic from '../models/Topic.js';

const topicsByTrack = {
  placement_hr: [
    'Tell me about yourself.',
    'What are your strengths and weaknesses?',
    'Why should we hire you?',
    'Describe a situation where you showed leadership.',
    'Tell me about a conflict you resolved in a team.',
    'What is your biggest achievement so far?',
    'Where do you see yourself in five years?',
    'Explain a challenge you overcame.',
    'What motivates you to work hard?',
    'How do you prioritize multiple deadlines?',
    'Describe your ideal work environment.',
    'Tell me about a time you made a mistake.',
    'How do you handle constructive feedback?',
    'Why are you interested in this role?',
    'What unique value will you bring to our team?',
  ],
  tech_60s: [
    'Explain REST APIs in 60 seconds.',
    'Explain the difference between SQL and NoSQL.',
    'What happens when you open a web page?',
    'Explain closures with a simple example.',
    'Describe the purpose of indexes in a database.',
    'Explain HTTP status codes 200, 404, and 500.',
    'What is the difference between authentication and authorization?',
    'Explain the event loop in JavaScript.',
    'What is an asynchronous function?',
    'Explain the difference between var, let, and const.',
    'What is a promise in JavaScript?',
    'Explain idempotency in API design.',
    'What is caching and why is it useful?',
    'Describe the difference between git merge and rebase.',
    'Explain how hashing differs from encryption.',
  ],
  abstract: [
    'What does success mean to you?',
    'If you could solve one global problem, what would it be?',
    'Is failure a better teacher than success?',
    'What makes a habit difficult to change?',
    'How does technology shape human relationships?',
    'What would you do with an extra hour every day?',
    'Does communication require agreement?',
    'What is the value of curiosity?',
    'How do people discover their strengths?',
    'What does meaningful work look like?',
    'Is confidence built or born?',
    'How should we measure personal growth?',
    'What is a better use of influence: power or trust?',
    'Why do first impressions matter?',
    'What does it mean to be a good listener?',
  ],
  research: [
    'Should India adopt a four-day work week?',
    'Can India meet its climate goals while sustaining rapid economic growth?',
    'Should social media platforms be legally responsible for curbing misinformation?',
    'How could the growth of UPI change the future of cash and digital payments?',
    'Should Indian cities restrict private vehicles to reduce air pollution?',
    'Should employees have a legal right to disconnect after work hours?',
    'Should AI-generated images and videos always be clearly labeled?',
    'How should India balance innovation and privacy when regulating digital personal data?',
    'Can green hydrogen meaningfully reduce India’s dependence on fossil fuels?',
    'Should gig workers receive benefits similar to those of full-time employees?',
    'Will India’s open digital commerce network make online markets more competitive?',
    'Should nuclear power play a larger role in India’s clean-energy transition?',
    'How might generative AI change entry-level jobs over the next five years?',
    'Should public services use facial recognition, and what safeguards would be necessary?',
    'Should data centers face stricter rules for electricity and water consumption?',
  ],
};

async function seedTopics() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not set.');
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const operations = Object.entries(topicsByTrack).flatMap(
    ([track, texts]) =>
      texts.map((text) => ({
        updateOne: {
          filter: { text, track },
          update: {
            $set: {
              text,
              track,
              isActive: true,
            },
          },
          upsert: true,
        },
      })),
  );

  const result = await Topic.bulkWrite(operations);
  console.log(
    `Topics seeded: ${result.upsertedCount} inserted, ${result.modifiedCount} updated.`,
  );

  await mongoose.disconnect();
}

seedTopics().catch(async (error) => {
  console.error('Topic seed failed:', error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});
