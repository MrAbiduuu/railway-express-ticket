import { randomUUID } from "node:crypto";
import express, {
  type ErrorRequestHandler,
  type Express,
  type Request,
  type Response,
} from "express";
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

const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  const requestId = `req_${randomUUID()}`;

  if (error instanceof SyntaxError && "body" in error) {
    res.status(400).json({
      error: {
        code: "INVALID_REQUEST",
        message: "Malformed request body.",
        requestId,
      },
    });
    return;
  }

  console.error(`Unhandled API error ${requestId}:`, error);

  if (res.headersSent) {
    next(error);
    return;
  }

  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "Something went wrong.",
      requestId,
    },
  });
};

app.use(errorHandler);

export default app;
