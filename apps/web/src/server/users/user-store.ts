import { ObjectId } from "mongodb";
import type { UserDocument } from "@cv-upgrader/shared";
import { getMongoDb } from "../mongo/client";

const USERS_COLLECTION = "users";

type UserRecord = Omit<UserDocument, "_id"> & {
  _id: ObjectId;
};

function mapUserRecord(record: UserRecord): UserDocument {
  return {
    ...record,
    _id: record._id.toHexString()
  };
}

export async function findUserByEmail(email: string) {
  const db = await getMongoDb();
  const record = await db.collection<UserRecord>(USERS_COLLECTION).findOne({
    email: email.trim().toLowerCase()
  });

  return record ? mapUserRecord(record) : null;
}

export async function findUserById(userId: string) {
  if (!ObjectId.isValid(userId)) {
    return null;
  }

  const db = await getMongoDb();
  const record = await db.collection<UserRecord>(USERS_COLLECTION).findOne({
    _id: new ObjectId(userId)
  });

  return record ? mapUserRecord(record) : null;
}

export async function createUser(input: {
  email: string;
  name: string;
  passwordHash: string;
  emailVerificationToken: string;
  emailVerificationExpiresAt: Date;
}) {
  const db = await getMongoDb();
  const now = new Date();
  const record: Omit<UserRecord, "_id"> = {
    email: input.email.trim().toLowerCase(),
    name: input.name.trim(),
    activeProjectId: null,
    emailVerified: null,
    auth: {
      passwordHash: input.passwordHash,
      emailVerificationToken: input.emailVerificationToken,
      emailVerificationExpiresAt: input.emailVerificationExpiresAt
    },
    profile: null,
    createdAt: now,
    updatedAt: now
  };

  const result = await db.collection<Omit<UserRecord, "_id">>(USERS_COLLECTION).insertOne(record);

  return {
    ...record,
    _id: result.insertedId.toHexString()
  } satisfies UserDocument;
}

export async function verifyUserEmailByToken(token: string) {
  const db = await getMongoDb();
  const now = new Date();
  const result = await db.collection<UserRecord>(USERS_COLLECTION).findOneAndUpdate(
    {
      "auth.emailVerificationToken": token,
      "auth.emailVerificationExpiresAt": {
        $gt: now
      }
    },
    {
      $set: {
        emailVerified: now,
        updatedAt: now,
        "auth.emailVerificationToken": null,
        "auth.emailVerificationExpiresAt": null
      }
    },
    {
      returnDocument: "after"
    }
  );

  return result ? mapUserRecord(result) : null;
}

export async function upsertGoogleUser(input: {
  email: string;
  name: string;
}) {
  const db = await getMongoDb();
  const now = new Date();
  const normalizedEmail = input.email.trim().toLowerCase();
  const result = await db.collection<UserRecord>(USERS_COLLECTION).findOneAndUpdate(
    {
      email: normalizedEmail
    },
    {
      $set: {
        email: normalizedEmail,
        name: input.name.trim() || normalizedEmail.split("@")[0] || "User",
        emailVerified: now,
        updatedAt: now,
        "auth.emailVerificationToken": null,
        "auth.emailVerificationExpiresAt": null
      },
      $setOnInsert: {
        activeProjectId: null,
        profile: null,
        createdAt: now
      }
    },
    {
      upsert: true,
      returnDocument: "after"
    }
  );

  return result ? mapUserRecord(result) : null;
}

export async function updateUserActiveProjectId(userId: string, activeProjectId: string | null) {
  if (!ObjectId.isValid(userId)) {
    return null;
  }

  const db = await getMongoDb();
  const now = new Date();
  const result = await db.collection<UserRecord>(USERS_COLLECTION).findOneAndUpdate(
    {
      _id: new ObjectId(userId)
    },
    {
      $set: {
        activeProjectId,
        updatedAt: now
      }
    },
    {
      returnDocument: "after"
    }
  );

  return result ? mapUserRecord(result) : null;
}
