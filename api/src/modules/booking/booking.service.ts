import { randomUUID } from "node:crypto";
import { ObjectId } from "mongodb";

import { trainCollection } from "../train/train.model.ts";
import { bookingsCollection, type IBooking } from "./booking.model.ts";

const ALLOWED_BODY_FIELDS = new Set(["trainId", "quantity", "passengerNames"]);
const MAX_TICKETS = 100;
const REFUND_MESSAGE =
  "Ticket is not available anymore. Your money will be refunded in 48 hours.";

export type BookingActor = {
  id: string;
};

export type BookingViewer = {
  id: string;
  role: "PASSENGER" | "OPERATOR" | "ADMIN";
};

export type CreateBookingInput = {
  trainId: string;
  quantity: number;
  passengerNames: string[];
};

export type BookingValidationIssue = {
  path: string;
  code: string;
  message: string;
};

export type PublicBooking = {
  id: string;
  userId: string;
  trainId: string;
  status: IBooking["status"];
  quantity: number;
  tickets: IBooking["tickets"];
  bookingReference?: string;
  totalPaid?: IBooking["totalPaid"];
  refundNotice?: {
    code: "REFUND_48H";
    message: string;
  };
  confirmedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

export class BookingError extends Error {
  status: number;
  code: string;
  issues?: BookingValidationIssue[];

  constructor(
    status: number,
    code: string,
    message: string,
    issues?: BookingValidationIssue[],
  ) {
    super(message);
    this.name = "BookingError";
    this.status = status;
    this.code = code;

    if (issues) {
      this.issues = issues;
    }
  }
}

function validationError(
  message: string,
  issues: BookingValidationIssue[],
): BookingError {
  return new BookingError(400, "VALIDATION_ERROR", message, issues);
}

function rejectUnknownFields(body: Record<string, unknown>) {
  const unknownFields = Object.keys(body).filter(
    (field) => !ALLOWED_BODY_FIELDS.has(field),
  );

  if (unknownFields.length > 0) {
    throw validationError(
      "Request validation failed.",
      unknownFields.map((field) => ({
        path: field,
        code: "UNKNOWN_FIELD",
        message: `"${field}" is not accepted when creating a booking.`,
      })),
    );
  }
}

function parseTrainId(value: unknown): ObjectId {
  if (typeof value !== "string" || !ObjectId.isValid(value)) {
    throw validationError("Request validation failed.", [
      {
        path: "trainId",
        code: "INVALID_ID",
        message: '"trainId" must be a valid train identifier.',
      },
    ]);
  }

  return new ObjectId(value);
}

function parseQuantity(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > MAX_TICKETS
  ) {
    throw validationError("Request validation failed.", [
      {
        path: "quantity",
        code: "INVALID_QUANTITY",
        message: `"quantity" must be an integer between 1 and ${MAX_TICKETS}.`,
      },
    ]);
  }

  return value;
}

function parsePassengerNames(value: unknown, quantity: number): string[] {
  if (!Array.isArray(value)) {
    throw validationError("Request validation failed.", [
      {
        path: "passengerNames",
        code: "INVALID_TYPE",
        message: '"passengerNames" must be an array of passenger names.',
      },
    ]);
  }

  if (value.length !== quantity) {
    throw validationError("Request validation failed.", [
      {
        path: "passengerNames",
        code: "COUNT_MISMATCH",
        message: "Passenger name count must equal ticket quantity.",
      },
    ]);
  }

  const names = value.map((name, index) => {
    if (typeof name !== "string" || !name.trim()) {
      throw validationError("Request validation failed.", [
        {
          path: `passengerNames[${index}]`,
          code: "REQUIRED",
          message: "Each passenger name must be a non-empty string.",
        },
      ]);
    }

    return name.trim();
  });

  return names;
}

function parseBookingInput(body: Record<string, unknown>): CreateBookingInput {
  rejectUnknownFields(body);

  const trainId = parseTrainId(body.trainId);
  const quantity = parseQuantity(body.quantity);
  const passengerNames = parsePassengerNames(body.passengerNames, quantity);

  return {
    trainId: trainId.toHexString(),
    quantity,
    passengerNames,
  };
}

function generateProviderTransactionId(): string {
  return `txn_${randomUUID().replaceAll("-", "")}`;
}

const createBooking = async (
  body: Record<string, unknown>,
  actor: BookingActor,
): Promise<IBooking> => {
  const input = parseBookingInput(body);
  const trainId = new ObjectId(input.trainId);
  const train = await trainCollection.findOne({ _id: trainId });

  if (!train) {
    throw new BookingError(404, "NOT_FOUND", "Train not found.");
  }

  const remainingSeats = Math.max(
    0,
    train.capacity - (train.confirmedCount ?? 0),
  );

  if (input.quantity > remainingSeats) {
    throw new BookingError(
      409,
      "QUANTITY_EXCEEDS_AVAILABILITY",
      "Quantity exceeds currently displayed remaining seats.",
    );
  }

  const now = new Date();
  const booking: IBooking = {
    _id: new ObjectId(),
    userId: actor.id,
    trainId,
    providerTransactionId: generateProviderTransactionId(),
    status: "PENDING_PAYMENT",
    quantity: input.quantity,
    tickets: input.passengerNames.map((passengerName) => ({ passengerName })),
    totalPaid: null,
    bookingReference: null,
    paymentSucceededAt: null,
    confirmedAt: null,
    refundNotice: null,
    createdAt: now,
    updatedAt: now,
  };

  // Submission is not a reservation: capacity, payments and booking
  // references are deliberately untouched until a verified payment success.
  await bookingsCollection.insertOne(booking);

  return booking;
};

const loadBookings = async (viewer: BookingViewer): Promise<IBooking[]> => {
  const filter = viewer.role === "PASSENGER" ? { userId: viewer.id } : {};
  const cursor = bookingsCollection
    .find(filter)
    .sort({ createdAt: -1 })
    .limit(100);

  return cursor.toArray();
};

const getBooking = async (
  bookingId: string,
  viewer: BookingViewer,
): Promise<IBooking> => {
  if (!ObjectId.isValid(bookingId)) {
    throw validationError("Request validation failed.", [
      {
        path: "bookingId",
        code: "INVALID_ID",
        message: '"bookingId" must be a valid booking identifier.',
      },
    ]);
  }

  const booking = await bookingsCollection.findOne({
    _id: new ObjectId(bookingId),
  });

  if (!booking) {
    throw new BookingError(404, "NOT_FOUND", "Booking not found.");
  }

  if (viewer.role === "PASSENGER" && booking.userId !== viewer.id) {
    throw new BookingError(404, "NOT_FOUND", "Booking not found.");
  }

  return booking;
};

const toPublicBooking = (booking: IBooking): PublicBooking => {
  const result: PublicBooking = {
    id: booking._id.toHexString(),
    userId: booking.userId,
    trainId: booking.trainId.toHexString(),
    status: booking.status,
    quantity: booking.quantity,
    tickets: booking.tickets,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
  };

  if (booking.bookingReference) {
    result.bookingReference = booking.bookingReference;
  }

  if (booking.totalPaid) {
    result.totalPaid = booking.totalPaid;
  }

  if (booking.confirmedAt) {
    result.confirmedAt = booking.confirmedAt;
  }

  if (booking.status === "PAID_UNCONFIRMED") {
    result.refundNotice = {
      code: "REFUND_48H",
      message: REFUND_MESSAGE,
    };
  }

  return result;
};

export default {
  createBooking,
  loadBookings,
  getBooking,
  toPublicBooking,
};
