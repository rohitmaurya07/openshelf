import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;
let usingMemory = false;

export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return { connection: mongoose.connection, isMemoryDb: usingMemory };
  }

  mongoose.set('strictQuery', true);

  if (env.useMemoryDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    usingMemory = true;
    await mongoose.connect(memoryServer.getUri(), { serverSelectionTimeoutMS: 5000 });
    return { connection: mongoose.connection, isMemoryDb: true };
  }

  try {
    await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 3000 });
    usingMemory = false;
    return { connection: mongoose.connection, isMemoryDb: false };
  } catch (err) {
    if (env.nodeEnv === 'development') {
      console.warn(
        `Local MongoDB unavailable (${err.message}). Starting in-memory MongoDB for development...`
      );
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      usingMemory = true;
      await mongoose.connect(memoryServer.getUri(), { serverSelectionTimeoutMS: 5000 });
      return { connection: mongoose.connection, isMemoryDb: true };
    }
    throw err;
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
    usingMemory = false;
  }
}
