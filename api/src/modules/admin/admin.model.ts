import { ObjectId } from "mongodb";

import { db } from "../../config/db.ts";

export const userRoles = ["PASSENGER", "OPERATOR", "ADMIN"] as const;

export type UserRole = (typeof userRoles)[number];

export interface IUser {
  _id: ObjectId;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role?: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export const userCollection = db.collection<IUser>("user");
