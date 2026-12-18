import app from "./app.ts";
import { connectToMongoDB } from "./config/db.ts";
import { ensureApplicationIndexes } from "./config/indexes.ts";

const port = Number(process.env.PORT ?? 5000);

await connectToMongoDB();
await ensureApplicationIndexes();

app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`);
});
