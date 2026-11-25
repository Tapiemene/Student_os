import os from "os";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

// A MongoDB just for the tests. It runs on this computer and is deleted when the tests end,
// so the tests never touch the real database on Atlas.
let server: MongoMemoryServer;

export async function startTestDatabase() {
  server = await MongoMemoryServer.create();
  // The MongoDB driver loads "os" with import(), which Jest doesn't allow inside a library.
  // Without it, the driver sends an empty description of the computer and MongoDB refuses to connect.
  await mongoose.connect(server.getUri(), { runtimeAdapters: { os } });
}

// Empties every collection, so each test starts with no users and no courses.
export async function clearTestDatabase() {
  for (const collection of Object.values(mongoose.connection.collections)) {
    await collection.deleteMany({});
  }
}

export async function stopTestDatabase() {
  await mongoose.disconnect();
  await server.stop();
}