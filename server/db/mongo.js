import { MongoClient } from 'mongodb';

const MONGODB_URI = process.env.MONGODB_URI || '';
const MONGODB_DB = process.env.MONGODB_DB || 'jobnest_docs';

let mongoClient = null;
let mongoDb = null;

export async function initMongo() {
  if (!MONGODB_URI) {
    return { connected: false, reason: 'MONGODB_URI not set; resume extraction docs stored in primary store.' };
  }
  try {
    mongoClient = new MongoClient(MONGODB_URI, {
      maxPoolSize: Number(process.env.MONGO_POOL_MAX || 20),
      serverSelectionTimeoutMS: 5000,
    });
    await mongoClient.connect();
    mongoDb = mongoClient.db(MONGODB_DB);
    await mongoDb.collection('resume_extractions').createIndex({ candidateId: 1, createdAt: -1 });
    await mongoDb.collection('ai_documents').createIndex({ entityType: 1, entityId: 1 });
    return { connected: true, database: MONGODB_DB };
  } catch (err) {
    mongoClient = null;
    mongoDb = null;
    return { connected: false, reason: err.message };
  }
}

export function getMongoDb() {
  return mongoDb;
}

export async function checkMongoHealth() {
  if (!mongoDb) return { connected: false };
  try {
    await mongoDb.command({ ping: 1 });
    return { connected: true, database: MONGODB_DB };
  } catch {
    return { connected: false };
  }
}

export async function saveResumeExtractionDoc(doc) {
  if (!mongoDb) return null;
  try {
    const result = await mongoDb.collection('resume_extractions').insertOne({
      ...doc,
      createdAt: new Date(),
    });
    return result.insertedId;
  } catch {
    return null;
  }
}

export async function closeMongo() {
  if (mongoClient) {
    await mongoClient.close();
    mongoClient = null;
    mongoDb = null;
  }
}
