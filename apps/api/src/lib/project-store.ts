import type { PersistedProjectState, SaveProjectStateInput } from "@cv-upgrader/shared";

type MongoModule = {
  MongoClient: new (uri: string) => {
    connect: () => Promise<void>;
    db: (name: string) => {
      collection: (name: string) => {
        findOne: (filter: Record<string, unknown>) => Promise<PersistedProjectState | null>;
        updateOne: (
          filter: Record<string, unknown>,
          update: Record<string, unknown>,
          options: Record<string, unknown>
        ) => Promise<unknown>;
      };
    };
  };
};

const memoryStore = new Map<string, PersistedProjectState>();
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME ?? "cv_upgrader";
const MONGODB_COLLECTION_NAME = process.env.MONGODB_COLLECTION_NAME ?? "cv_projects";

let mongoClientPromise: Promise<InstanceType<MongoModule["MongoClient"]> | null> | null = null;
let hasLoggedMongoWarning = false;

function getStoreKey(projectId: string, userId: string) {
  return `${userId}:${projectId}`;
}

async function loadMongoModule() {
  try {
    return (await Function('return import("mongodb")')()) as MongoModule;
  } catch (error) {
    if (!hasLoggedMongoWarning) {
      console.warn("[cv-upgrader][mongo] MongoDB driver is not installed or could not be loaded.", error);
      hasLoggedMongoWarning = true;
    }

    return null;
  }
}

async function getMongoClient() {
  if (!process.env.MONGODB_URI) {
    return null;
  }

  if (!mongoClientPromise) {
    mongoClientPromise = (async () => {
      const mongoModule = await loadMongoModule();

      if (!mongoModule) {
        return null;
      }

      try {
        const client = new mongoModule.MongoClient(process.env.MONGODB_URI as string);
        await client.connect();
        return client;
      } catch (error) {
        console.error("[cv-upgrader][mongo] Failed to connect to MongoDB.", error);
        return null;
      }
    })();
  }

  return mongoClientPromise;
}

async function getMongoCollection() {
  const client = await getMongoClient();

  if (!client) {
    return null;
  }

  return client.db(MONGODB_DB_NAME).collection(MONGODB_COLLECTION_NAME);
}

function createDefaultState(projectId: string, userId: string): PersistedProjectState {
  const now = new Date().toISOString();

  return {
    projectId,
    userId,
    onboardingDraft: null,
    questionSet: null,
    questionAnswers: [],
    generatedDraft: null,
    createdAt: now,
    updatedAt: now
  };
}

export async function loadProjectState(projectId: string, userId: string) {
  const collection = await getMongoCollection();

  if (collection) {
    const item = await collection.findOne({ projectId, userId });

    return {
      item,
      persistence: "mongo" as const
    };
  }

  return {
    item: memoryStore.get(getStoreKey(projectId, userId)) ?? null,
    persistence: "memory" as const
  };
}

export async function saveProjectState(input: SaveProjectStateInput) {
  const current = (await loadProjectState(input.projectId, input.userId)).item ??
    createDefaultState(input.projectId, input.userId);

  const nextState: PersistedProjectState = {
    ...current,
    onboardingDraft:
      input.onboardingDraft !== undefined ? input.onboardingDraft : current.onboardingDraft,
    questionSet: input.questionSet !== undefined ? input.questionSet : current.questionSet,
    questionAnswers:
      input.questionAnswers !== undefined ? input.questionAnswers : current.questionAnswers,
    generatedDraft:
      input.generatedDraft !== undefined ? input.generatedDraft : current.generatedDraft,
    updatedAt: new Date().toISOString()
  };
  const { createdAt, ...mutableState } = nextState;

  const collection = await getMongoCollection();

  if (collection) {
    await collection.updateOne(
      { projectId: input.projectId, userId: input.userId },
      {
        $set: mutableState,
        $setOnInsert: {
          createdAt
        }
      },
      { upsert: true }
    );

    return {
      item: nextState,
      persistence: "mongo" as const
    };
  }

  memoryStore.set(getStoreKey(input.projectId, input.userId), nextState);

  return {
    item: nextState,
    persistence: "memory" as const
  };
}

export function isMongoConfigured() {
  return Boolean(process.env.MONGODB_URI);
}
