import { MongoClient } from "mongodb";
import "dotenv/config";

const client = new MongoClient(
  `mongodb://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@ac-kadysj4-shard-00-00.tl59rl3.mongodb.net:27017,ac-kadysj4-shard-00-01.tl59rl3.mongodb.net:27017,ac-kadysj4-shard-00-02.tl59rl3.mongodb.net:27017/?ssl=true&replicaSet=atlas-c696x5-shard-0&authSource=admin`,
);

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}

export const db = client.db("railwayDB");

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
  await client.close();
}
