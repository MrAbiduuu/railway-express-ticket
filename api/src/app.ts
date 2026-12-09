import express, { type Express, type Request, type Response } from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./modules/identity/auth.ts";
import router from "./routes/index.ts";

const app: Express = express();

app.use(
  express.urlencoded({
    extended: true,
  }),
);

app.use(
  cors({
    origin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    credentials: true,
  }),
);

// Better Auth must be mounted before body-parsing middleware. Express 5 uses
// the named wildcard syntax.
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());
app.use("/api/v1", router);

app.get("/", (req: Request, res: Response) => {
  res.send({ message: "Hello Rail Buddy!" });
});

export default app;
