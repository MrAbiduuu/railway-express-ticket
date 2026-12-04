import { MongoClient } from "mongodb";
import "dotenv/config";

const mongoUri =
  process.env.MONGODB_URI ??
  process.env.DATABASE_URL ??
  `mongodb://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@ac-kadysj4-shard-00-00.tl59rl3.mongodb.net:27017,ac-kadysj4-shard-00-01.tl59rl3.mongodb.net:27017,ac-kadysj4-shard-00-02.tl59rl3.mongodb.net:27017/?ssl=true&replicaSet=atlas-c696x5-shard-0&authSource=admin`;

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

