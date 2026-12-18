import { ObjectId } from "mongodb";

import bookingService, {
  type BookingSummary,
} from "../booking/booking.service.ts";
import trainService, { type TrainSummary } from "../train/train.service.ts";
import {
  userCollection,
  userRoles,
  type IUser,
  type UserRole,
} from "./admin.model.ts";

export class AdminRoleChangeError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "AdminRoleChangeError";
    this.status = status;
    this.code = code;
  }
}

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  role: UserRole;
  createdAt: Date;
};

export type AdminDashboardSummary = {
  users: {
    total: number;
    byRole: Record<UserRole, number>;
  };
  trains: TrainSummary;
  bookings: BookingSummary;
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
  const currentUser = await userCollection.findOne(
    { _id: objectId },
    { projection: { role: 1 } },
  );

  if (!currentUser) {
    return null;
  }

  if (currentUser.role === "ADMIN" && role !== "ADMIN") {
    const adminCount = await userCollection.countDocuments({ role: "ADMIN" });

    if (adminCount <= 1) {
      throw new AdminRoleChangeError(
        409,
        "LAST_ADMIN",
        "At least one administrator must remain.",
      );
    }
  }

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

const getDashboardSummary = async (): Promise<AdminDashboardSummary> => {
  const [bookings, trains, roleRows] = await Promise.all([
    bookingService.getBookingSummary(),
    trainService.getTrainSummary(),
    userCollection
      .aggregate<{ _id: UserRole; count: number }>([
        {
          $group: {
            _id: { $ifNull: ["$role", "PASSENGER"] },
            count: { $sum: 1 },
          },
        },
      ])
      .toArray(),
  ]);

  const byRole: Record<UserRole, number> = {
    PASSENGER: 0,
    OPERATOR: 0,
    ADMIN: 0,
  };

  let totalUsers = 0;

  for (const row of roleRows) {
    totalUsers += row.count;

    if (userRoles.includes(row._id)) {
      byRole[row._id] = row.count;
    }
  }

  return {
    users: {
      total: totalUsers,
      byRole,
    },
    trains,
    bookings,
  };
};

export default { listUsers, changeUserRole, getDashboardSummary };
