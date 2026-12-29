// Starts one throwaway MongoDB for the whole run. Each test file uses its own database in it.
import { MongoMemoryServer } from "mongodb-memory-server-core";

let mongo;

export const globalSetup = async () => {
  mongo = await MongoMemoryServer.create({ binary: { version: "7.0.14" } });
  process.env.TEST_MONGODB_URI = mongo.getUri();
};

export const globalTeardown = () => mongo?.stop();
