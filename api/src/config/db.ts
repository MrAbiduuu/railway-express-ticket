import { MongoClient } from "mongodb";
import "dotenv/config";

const mongoUri = (
  process.env.MONGODB_URI ??
  process.env.DATABASE_URL ??
  ""
).trim();

if (!mongoUri) {
  throw new Error(
    "MONGODB_URI is required. Set it in the API environment before starting the server.",
  );
}

const client = new MongoClient(mongoUri);

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.error("Failed to connect to MongoDB.");
    console.dir(err);
    throw err;
  }
}

export const db = client.db(process.env.MONGODB_DB_NAME ?? "railwayDB");

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
  await client.close();
}

export { client };
