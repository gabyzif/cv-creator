import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { MongoClient } from "mongodb";

declare global {
  // eslint-disable-next-line no-var
  var __cvUpgraderMongoClientPromise__: Promise<MongoClient> | undefined;
}

function hydrateMongoEnvFromApiEnvFile() {
  if (process.env.MONGODB_URI) {
    return;
  }

  const apiEnvPath = path.resolve(process.cwd(), "../api/.env.local");

  if (!existsSync(apiEnvPath)) {
    return;
  }

  const envFile = readFileSync(apiEnvPath, "utf8");
  const envLines = envFile.split(/\r?\n/);
  const parsedValues = envLines.reduce<Record<string, string>>((accumulator, line) => {
    const trimmedLine = line.trim();

    if (!trimmedLine || trimmedLine.startsWith("#")) {
      return accumulator;
    }

    const separatorIndex = trimmedLine.indexOf("=");

    if (separatorIndex === -1) {
      return accumulator;
    }

    const key = trimmedLine.slice(0, separatorIndex).trim();
    const value = trimmedLine.slice(separatorIndex + 1).trim();

    if (key) {
      accumulator[key] = value;
    }

    return accumulator;
  }, {});

  process.env.MONGODB_URI = parsedValues.MONGODB_URI ?? process.env.MONGODB_URI;
  process.env.MONGODB_DB_NAME = parsedValues.MONGODB_DB_NAME ?? process.env.MONGODB_DB_NAME;
}

hydrateMongoEnvFromApiEnvFile();

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME ?? "cv_upgrader";

if (!MONGODB_URI) {
  throw new Error("Missing MONGODB_URI.");
}

const mongoClient = new MongoClient(MONGODB_URI);

const clientPromise =
  global.__cvUpgraderMongoClientPromise__ ?? mongoClient.connect();

if (process.env.NODE_ENV !== "production") {
  global.__cvUpgraderMongoClientPromise__ = clientPromise;
}

export async function getMongoClient() {
  return clientPromise;
}

export async function getMongoDb() {
  const client = await getMongoClient();
  return client.db(MONGODB_DB_NAME);
}
