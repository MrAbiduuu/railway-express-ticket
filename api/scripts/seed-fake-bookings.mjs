/**
 * One-off dev helper: inserts 67 fake booking records for demo/testing.
 *
 * Usage:
 *   node scripts/seed-fake-bookings.mjs
 *   node scripts/seed-fake-bookings.mjs --dry-run
 *
 * Does NOT adjust train confirmedCount (fake seed data only).
 */
import "dotenv/config";
import { MongoClient, ObjectId } from "mongodb";

const DRY_RUN = process.argv.includes("--dry-run");
const TARGET = 67;

const mongoUri =
  process.env.MONGODB_URI ??
  process.env.DATABASE_URL ??
  "";

if (!mongoUri) {
  console.error("MONGODB_URI is required.");
  process.exit(1);
}

const client = new MongoClient(mongoUri);
await client.connect();
const db = client.db(process.env.MONGODB_DB_NAME ?? "railwayDB");

const trains = await db
  .collection("trains")
  .find({}, { projection: { _id: 1, name: 1, fare: 1 } })
  .toArray();
const passengers = await db
  .collection("user")
  .find({ role: "PASSENGER" }, { projection: { _id: 1, name: 1, email: 1 } })
  .toArray();

if (trains.length === 0) {
  console.error("No trains found; cannot create bookings.");
  await client.close();
  process.exit(1);
}
if (passengers.length === 0) {
  console.error("No passenger users found; cannot create bookings.");
  await client.close();
  process.exit(1);
}

const firstNames = [
  "Arif", "Nusrat", "Tanvir", "Farhana", "Rakib", "Sadia", "Imran", "Mitu",
  "Shamim", "Ayesha", "Jahid", "Tasnim", "Mahmud", "Ruma", "Sabbir", "Nadia",
  "Fahim", "Sumaiya", "Rafiq", "Sharmin", "Kamrul", "Lamia", "Nayeem", "Priya",
  "Sohel", "Maliha", "Hasan", "Tania", "Biplob", "Farzana", "Mehedi", "Roksana",
  "Ashik", "Sanjida", "Touhid", "Elma", "Parvez", "Nasrin", "Shuvo", "Jannat",
  "Mamun", "Rifat", "Anika", "Sakib", "Moumita", "Habib", "Sabrina", "Omar",
  "Faria", "Rubel",
];
const lastNames = [
  "Hossain", "Rahman", "Ahmed", "Islam", "Khan", "Chowdhury", "Akter",
  "Sultana", "Mia", "Uddin", "Das", "Talukder", "Sarkar", "Biswas",
  "Mahmud", "Alam", "Hasan", "Karim", "Begum", "Sheikh",
];

function pick(arr, i) {
  return arr[i % arr.length];
}

function passengerName(i, offset = 0) {
  return `${pick(firstNames, i + offset)} ${pick(lastNames, i * 3 + offset)}`;
}

function makeTxnId(i) {
  const hex = (i + 1).toString(16).padStart(12, "0");
  return `txn_seedfake_${hex}${i % 7}${i % 11}${i % 13}`;
}

function makeRef(i) {
  return `TKT-SEED-${String(100000 + i).slice(-6)}`;
}

// Status distribution for 67: 40 CONFIRMED, 17 PENDING_PAYMENT, 10 PAID_UNCONFIRMED
const statuses = [];
for (let i = 0; i < 40; i++) statuses.push("CONFIRMED");
for (let i = 0; i < 17; i++) statuses.push("PENDING_PAYMENT");
for (let i = 0; i < 10; i++) statuses.push("PAID_UNCONFIRMED");
// deterministic shuffle
for (let i = statuses.length - 1; i > 0; i--) {
  const j = (i * 7 + 3) % (i + 1);
  [statuses[i], statuses[j]] = [statuses[j], statuses[i]];
}

const now = Date.now();
const docs = [];

for (let i = 0; i < TARGET; i++) {
  const train = trains[i % trains.length];
  const user = passengers[i % passengers.length];
  const status = statuses[i];
  const quantity = (i % 4) + 1; // 1-4 tickets
  const tickets = [];
  for (let t = 0; t < quantity; t++) {
    tickets.push({ passengerName: passengerName(i, t) });
  }

  // Spread createdAt over the last 30 days, with a stable per-item offset
  const daysAgo = (i % 30) + (i % 3) * 0.1;
  const createdAt = new Date(now - daysAgo * 24 * 60 * 60 * 1000 - (i % 3600) * 1000);
  const updatedAt = new Date(createdAt.getTime() + (i % 5) * 60 * 1000);

  const fareMinor = train.fare?.amountMinor ?? 50000;
  const totalPaid = { amountMinor: fareMinor * quantity, currency: "BDT" };

  const doc = {
    _id: new ObjectId(),
    userId: user._id.toHexString(),
    trainId: train._id,
    providerTransactionId: makeTxnId(i),
    status,
    quantity,
    tickets,
    totalPaid: status === "PENDING_PAYMENT" ? null : totalPaid,
    bookingReference: status === "CONFIRMED" ? makeRef(i) : null,
    paymentSucceededAt:
      status === "PENDING_PAYMENT" ? null : new Date(createdAt.getTime() + 2 * 60 * 1000),
    confirmedAt:
      status === "CONFIRMED" ? new Date(createdAt.getTime() + 3 * 60 * 1000) : null,
    refundNotice:
      status === "PAID_UNCONFIRMED"
        ? { code: "REFUND_48H", shownAt: new Date(createdAt.getTime() + 5 * 60 * 1000) }
        : null,
    createdAt,
    updatedAt,
  };

  docs.push(doc);
}

const summary = docs.reduce((acc, d) => {
  acc[d.status] = (acc[d.status] || 0) + 1;
  return acc;
}, {});

console.log(`Prepared ${docs.length} booking documents.`);
console.log("Status breakdown:", summary);
console.log(`Trains used: ${trains.length}, passengers used: ${passengers.length}`);
console.log(`Sample:`, JSON.stringify({
  id: docs[0]._id.toHexString(),
  userId: docs[0].userId,
  trainId: docs[0].trainId.toHexString(),
  status: docs[0].status,
  quantity: docs[0].quantity,
  tickets: docs[0].tickets,
  bookingReference: docs[0].bookingReference,
  totalPaid: docs[0].totalPaid,
}, null, 2));

if (DRY_RUN) {
  console.log("Dry run — no documents inserted.");
  await client.close();
  process.exit(0);
}

const result = await db.collection("bookings").insertMany(docs, { ordered: true });
console.log(`Inserted ${result.insertedCount} bookings.`);

const total = await db.collection("bookings").countDocuments();
const byStatus = await db
  .collection("bookings")
  .aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }, { $sort: { _id: 1 } }])
  .toArray();
console.log("Collection total now:", total);
console.log("By status now:", byStatus);

await client.close();
