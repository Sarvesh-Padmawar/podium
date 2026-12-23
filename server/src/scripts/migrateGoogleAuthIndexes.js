import 'dotenv/config';
import mongoose from 'mongoose';

async function ensureSparseUniqueIndex(collection, field) {
  const indexes = await collection.indexes();
  const existing = indexes.find((index) => (
    Object.keys(index.key).length === 1 && index.key[field] === 1
  ));

  if (existing?.unique === true && existing.sparse === true) {
    return;
  }

  if (existing) {
    await collection.dropIndex(existing.name);
  }

  await collection.createIndex(
    { [field]: 1 },
    { unique: true, sparse: true },
  );
}

async function migrate() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI must be configured to update auth indexes.');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const users = mongoose.connection.db.collection('users');
  await ensureSparseUniqueIndex(users, 'handle');
  await ensureSparseUniqueIndex(users, 'googleId');
  console.log('Google auth indexes are ready.');
}

try {
  await migrate();
} catch (error) {
  console.error('Google auth index migration failed:', error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
