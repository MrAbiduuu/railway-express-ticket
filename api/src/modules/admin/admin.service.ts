import { ObjectId } from "mongodb";

import {
  userCollection,
  userRoles,
  type IUser,
  type UserRole,
} from "./admin.model.ts";

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  role: UserRole;
  createdAt: Date;
};

const userProjection = {
  name: 1,
  email: 1,
  emailVerified: 1,
  image: 1,
  role: 1,
  createdAt: 1,
} as const;

function toPublicUser(user: IUser): PublicUser {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    emailVerified: Boolean(user.emailVerified),
    image: user.image ?? null,
    role: user.role ?? "PASSENGER",
    createdAt: user.createdAt,
  };
}

export function isUserRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" &&
    userRoles.includes(value as UserRole)
  );
}

const listUsers = async (): Promise<PublicUser[]> => {
  const users = await userCollection
    .find({}, { projection: userProjection })
    .sort({ createdAt: -1 })
    .toArray();

  return users.map(toPublicUser);
};

const changeUserRole = async (
  userId: string,
  role: UserRole
): Promise<PublicUser | null> => {
  // Better Auth stores user ids as MongoDB ObjectIds.
  if (!/^[a-f\d]{24}$/i.test(userId)) {
    return null;
  }

  const objectId = new ObjectId(userId);
  const result = await userCollection.updateOne(
    { _id: objectId },
    { $set: { role, updatedAt: new Date() } }
  );

  if (result.matchedCount === 0) {
    return null;
  }

  const user = await userCollection.findOne(
    { _id: objectId },
    { projection: userProjection }
  );

  return user ? toPublicUser(user) : null;
};

export default { listUsers, changeUserRole };
