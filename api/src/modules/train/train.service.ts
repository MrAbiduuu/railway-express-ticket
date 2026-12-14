import { ObjectId } from "mongodb";

import { trainCollection, type ITrain } from "./train.model.ts";

export type TrainSearchFilters = {
  from?: string;
  to?: string;
  date?: string;
  passengers?: number;
};

export type TrainActor = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export type TrainFareInput = {
  amountMinor: number;
  currency: "BDT";
};

export type TrainInput = {
  name: string;
  number: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  fare: TrainFareInput;
};

export type TrainSummary = {
  total: number;
  capacity: number;
  confirmedTickets: number;
  remainingSeats: number;
};

export class TrainError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "TrainError";
    this.status = status;
    this.code = code;
  }
}

const FIXED_CAPACITY = 100 as const;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

function toObjectId(value: string): ObjectId {
  if (!ObjectId.isValid(value)) {
    throw new TrainError(400, "INVALID_ID", "Invalid identifier.");
  }

  return new ObjectId(value);
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new TrainError(400, "VALIDATION_ERROR", `"${field}" is required.`);
  }

  return value.trim();
}

function requireTime(value: unknown, field: string): string {
  const time = requireString(value, field);

  if (!timePattern.test(time)) {
    throw new TrainError(
      400,
      "VALIDATION_ERROR",
      `"${field}" must be a valid time such as "08:30".`,
    );
  }

  return time;
}

function requireFare(value: unknown): TrainFareInput {
  if (!value || typeof value !== "object") {
    throw new TrainError(
      400,
      "VALIDATION_ERROR",
      '"fare" must be an object with amountMinor and currency.',
    );
  }

  const fare = value as Record<string, unknown>;
  const amountMinor = fare.amountMinor;
  const currency = fare.currency;

  if (
    typeof amountMinor !== "number" ||
    !Number.isInteger(amountMinor) ||
    amountMinor <= 0
  ) {
    throw new TrainError(
      400,
      "VALIDATION_ERROR",
      '"fare.amountMinor" must be a positive integer.',
    );
  }

  if (currency !== "BDT") {
    throw new TrainError(
      400,
      "VALIDATION_ERROR",
      '"fare.currency" must be "BDT".',
    );
  }

  return { amountMinor, currency: "BDT" };
}

function rejectServerOwnedFields(body: Record<string, unknown>) {
  if ("capacity" in body || "confirmedCount" in body) {
    throw new TrainError(
      403,
      "CAPACITY_CHANGE_FORBIDDEN",
      "Train capacity is fixed at 100 and cannot be changed.",
    );
  }
}

function parseTrainInput(body: Record<string, unknown>): TrainInput {
  return {
    name: requireString(body.name, "name"),
    number: requireString(body.number, "number"),
    origin: requireString(body.origin, "origin"),
    destination: requireString(body.destination, "destination"),
    departureTime: requireTime(body.departureTime, "departureTime"),
    arrivalTime: requireTime(body.arrivalTime, "arrivalTime"),
    fare: requireFare(body.fare),
  };
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parsePassengers(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value) && value >= 1) {
    return Math.floor(value);
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed >= 1) return Math.floor(parsed);
  }
  return undefined;
}

const loadAllTrains = async (
  filters: TrainSearchFilters = {},
): Promise<ITrain[]> => {
  const query: Record<string, unknown> = {};

  const from = typeof filters.from === "string" ? filters.from.trim() : "";
  const to = typeof filters.to === "string" ? filters.to.trim() : "";
  const passengers = parsePassengers(filters.passengers);

  if (from) {
    query.origin = { $regex: escapeRegex(from), $options: "i" };
  }

  if (to) {
    query.destination = { $regex: escapeRegex(to), $options: "i" };
  }

  if (passengers) {
    query.$expr = {
      $gte: [
        { $subtract: ["$capacity", { $ifNull: ["$confirmedCount", 0] }] },
        passengers,
      ],
    };
  }

  return trainCollection.find(query).sort({ createdAt: -1 }).toArray();
};

const getTrainSummary = async (): Promise<TrainSummary> => {
  const [row] = await trainCollection
    .aggregate<{
      total: number;
      capacity: number;
      confirmedTickets: number;
    }>([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          capacity: { $sum: "$capacity" },
          confirmedTickets: { $sum: { $ifNull: ["$confirmedCount", 0] } },
        },
      },
    ])
    .toArray();

  const capacity = row?.capacity ?? 0;
  const confirmedTickets = row?.confirmedTickets ?? 0;

  return {
    total: row?.total ?? 0,
    capacity,
    confirmedTickets,
    remainingSeats: Math.max(0, capacity - confirmedTickets),
  };
};

const getTrain = async (trainId: string): Promise<ITrain> => {
  const train = await trainCollection.findOne({ _id: toObjectId(trainId) });

  if (!train) {
    throw new TrainError(404, "TRAIN_NOT_FOUND", "Train not found.");
  }

  return train;
};

const createTrain = async (
  body: Record<string, unknown>,
  actor: TrainActor,
): Promise<ITrain> => {
  rejectServerOwnedFields(body);
  const input = parseTrainInput(body);
  const now = new Date();

  const train: ITrain = {
    _id: new ObjectId(),
    ...input,
    timezone: "Asia/Dhaka",
    capacity: FIXED_CAPACITY,
    confirmedCount: 0,
    createdBy: toObjectId(actor.id),
    createdByName: actor.name,
    createdByEmail: actor.email,
    createdAt: now,
    updatedAt: now,
  };

  await trainCollection.insertOne(train);

  return train;
};

const updateTrain = async (
  trainId: string,
  body: Record<string, unknown>,
): Promise<ITrain> => {
  rejectServerOwnedFields(body);
  const id = toObjectId(trainId);
  const train = await trainCollection.findOne({ _id: id });

  if (!train) {
    throw new TrainError(404, "TRAIN_NOT_FOUND", "Train not found.");
  }

  const updates: Partial<TrainInput> & { updatedAt?: Date } = {};

  if ("name" in body) {
    updates.name = requireString(body.name, "name");
  }

  if ("number" in body) {
    updates.number = requireString(body.number, "number");
  }

  if ("origin" in body) {
    updates.origin = requireString(body.origin, "origin");
  }

  if ("destination" in body) {
    updates.destination = requireString(body.destination, "destination");
  }

  if ("departureTime" in body) {
    updates.departureTime = requireTime(body.departureTime, "departureTime");
  }

  if ("arrivalTime" in body) {
    updates.arrivalTime = requireTime(body.arrivalTime, "arrivalTime");
  }

  if ("fare" in body) {
    updates.fare = requireFare(body.fare);
  }

  if (Object.keys(updates).length === 0) {
    throw new TrainError(
      400,
      "NO_UPDATE_FIELDS",
      "Provide at least one train field to update.",
    );
  }

  updates.updatedAt = new Date();

  const updated = await trainCollection.findOneAndUpdate(
    { _id: id },
    { $set: updates },
    { returnDocument: "after" },
  );

  if (!updated) {
    throw new TrainError(404, "TRAIN_NOT_FOUND", "Train not found.");
  }

  return updated;
};

export default {
  loadAllTrains,
  getTrainSummary,
  getTrain,
  createTrain,
  updateTrain,
};
