import { bookingsCollection } from "../modules/booking/booking.model.ts";
import { paymentsCollection } from "../modules/payment/payment.model.ts";
import { trainCollection } from "../modules/train/train.model.ts";

export async function ensureApplicationIndexes() {
  await Promise.all([
    trainCollection.createIndex(
      { origin: 1, destination: 1, departureTime: 1 },
      { name: "trains_origin_destination_departureTime_idx" },
    ),

    bookingsCollection.createIndex(
      { providerTransactionId: 1 },
      { name: "bookings_providerTransactionId_unique", unique: true },
    ),
    bookingsCollection.createIndex(
      { userId: 1, createdAt: -1 },
      { name: "bookings_userId_createdAt_idx" },
    ),
    bookingsCollection.createIndex(
      { trainId: 1, status: 1 },
      { name: "bookings_trainId_status_idx" },
    ),
    bookingsCollection.createIndex(
      { status: 1, createdAt: -1 },
      { name: "bookings_status_createdAt_idx" },
    ),
    bookingsCollection.createIndex(
      { createdAt: -1 },
      { name: "bookings_createdAt_idx" },
    ),
    bookingsCollection.createIndex(
      { bookingReference: 1 },
      {
        name: "bookings_bookingReference_partial_unique",
        unique: true,
        partialFilterExpression: { bookingReference: { $type: "string" } },
      },
    ),

    paymentsCollection.createIndex(
      { providerTransactionId: 1 },
      { name: "payments_providerTransactionId_unique", unique: true },
    ),
    paymentsCollection.createIndex(
      { bookingId: 1 },
      { name: "payments_bookingId_idx" },
    ),
  ]);
}
