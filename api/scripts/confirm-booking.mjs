/**
 * Development-only helper: confirms a PENDING_PAYMENT booking without a real
 * SSLCommerz checkout. It performs the same transaction as the verified
 * payment-success path: create the succeeded payment record, atomically
 * increment trains.confirmedCount, then mark the booking CONFIRMED.
 *
 * NEVER expose this as an API route or use it in production.
 *
 * Usage:
 *   node scripts/confirm-booking.mjs <bookingId>
 *   node scripts/confirm-booking.mjs <email>
 *   node scripts/confirm-booking.mjs <email> --all
 */
import "dotenv/config";
import { MongoClient, ObjectId } from "mongodb";

const target = process.argv[2];
const confirmAll = process.argv.includes("--all");

if (!target) {
  console.error(
    "Usage: node scripts/confirm-booking.mjs <bookingId | email> [--all]",
  );
  process.exit(1);
}

const mongoUri =
  process.env.MONGODB_URI ??
  process.env.DATABASE_URL ??
  `mongodb://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@ac-kadysj4-shard-00-00.tl59rl3.mongodb.net:27017,ac-kadysj4-shard-00-01.tl59rl3.mongodb.net:27017,ac-kadysj4-shard-00-02.tl59rl3.mongodb.net:27017/?ssl=true&replicaSet=atlas-c696x5-shard-0&authSource=admin`;

const client = new MongoClient(mongoUri);
await client.connect();
const db = client.db(process.env.MONGODB_DB_NAME ?? "railwayDB");
const users = db.collection("user");
const bookings = db.collection("bookings");
const payments = db.collection("payments");
const trains = db.collection("trains");

async function findBookings() {
  if (ObjectId.isValid(target) && target.length === 24) {
    const booking = await bookings.findOne({ _id: new ObjectId(target) });
    return booking ? [booking] : [];
  }

  const email = target.trim().toLowerCase();
  const user = await users.findOne({ email });
  if (!user) {
    throw new Error(`No user found with email ${email}.`);
  }

  const query = {
    userId: user._id.toHexString(),
    status: "PENDING_PAYMENT",
  };

  if (confirmAll) {
    return bookings.find(query).sort({ createdAt: 1 }).toArray();
  }

  const latest = await bookings
    .find(query)
    .sort({ createdAt: -1 })
    .limit(1)
    .next();

  return latest ? [latest] : [];
}

async function confirmBooking(booking) {
  const session = client.startSession();

  try {
    let outcome = "NO_OP";
    let bookingReference = booking.bookingReference ?? null;

    await session.withTransaction(async () => {
      outcome = "NO_OP";

      const current = await bookings.findOne(
        { _id: booking._id },
        { session },
      );

      if (!current || current.status !== "PENDING_PAYMENT") {
        return;
      }

      const existingPayment = await payments.findOne(
        { providerTransactionId: current.providerTransactionId },
        { session },
      );

      if (existingPayment) {
        return;
      }

      const train = await trains.findOne({ _id: current.trainId }, { session });
      if (!train) {
        throw new Error(`Train ${current.trainId} not found.`);
      }

      const now = new Date();
      const amountMinor = train.fare.amountMinor * current.quantity;

      await payments.insertOne(
        {
          _id: new ObjectId(),
          bookingId: current._id,
          provider: "SSLCOMMERZ",
          providerTransactionId: current.providerTransactionId,
          providerValidationId: `MANUAL_VAL_${current._id.toHexString()}`,
          status: "SUCCEEDED",
          amount: { amountMinor, currency: "BDT" },
          receivedAt: now,
          createdAt: now,
          updatedAt: now,
        },
        { session },
      );

      const reserved = await trains.findOneAndUpdate(
        {
          _id: current.trainId,
          $expr: {
            $lte: [
              { $add: ["$confirmedCount", current.quantity] },
              "$capacity",
            ],
          },
        },
        { $inc: { confirmedCount: current.quantity } },
        { session, returnDocument: "after" },
      );

      if (!reserved) {
        await bookings.updateOne(
          { _id: current._id, status: "PENDING_PAYMENT" },
          {
            $set: {
              status: "PAID_UNCONFIRMED",
              paymentSucceededAt: now,
              totalPaid: { amountMinor, currency: "BDT" },
              refundNotice: { code: "REFUND_48H", shownAt: now },
              updatedAt: now,
            },
          },
          { session },
        );
        outcome = "PAID_UNCONFIRMED";
        return;
      }

      bookingReference = `TKT-MANUAL-${current._id
        .toHexString()
        .slice(-6)
        .toUpperCase()}`;

      await bookings.updateOne(
        { _id: current._id, status: "PENDING_PAYMENT" },
        {
          $set: {
            status: "CONFIRMED",
            bookingReference,
            paymentSucceededAt: now,
            confirmedAt: now,
            totalPaid: { amountMinor, currency: "BDT" },
            refundNotice: null,
            updatedAt: now,
          },
        },
        { session },
      );

      outcome = "CONFIRMED";
    });

    return { outcome, bookingReference };
  } finally {
    await session.endSession();
  }
}

const pendingBookings = await findBookings();

if (pendingBookings.length === 0) {
  console.log("No PENDING_PAYMENT booking found for the given target.");
  await client.close();
  process.exit(0);
}

for (const booking of pendingBookings) {
  const result = await confirmBooking(booking);
  console.log(
    `${booking._id.toHexString()} (${booking.quantity} tickets): ${result.outcome}${
      result.bookingReference ? ` — ${result.bookingReference}` : ""
    }`,
  );
}

const trainIds = [...new Set(pendingBookings.map((booking) => booking.trainId.toHexString()))];
for (const trainId of trainIds) {
  const train = await trains.findOne({ _id: new ObjectId(trainId) });
  if (train) {
    console.log(
      `${train.name}: confirmedCount=${train.confirmedCount}, remaining=${
        train.capacity - train.confirmedCount
      }`,
    );
  }
}

await client.close();
