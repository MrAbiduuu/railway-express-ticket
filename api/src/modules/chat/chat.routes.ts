import { GoogleGenAI } from "@google/genai";
import { Router, type NextFunction, type Request, type Response } from "express";

import { getViewer, requireViewer } from "../identity/session.ts";

export const chatRouter = Router();

const MAX_MESSAGE_LENGTH = 2_000;
const RATE_WINDOW_MS = 60_000;
const MAX_MESSAGES_PER_WINDOW = 10;

type RateEntry = {
  count: number;
  resetAt: number;
};

const attempts = new Map<string, RateEntry>();

class ChatRequestError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ChatRequestError";
    this.status = status;
    this.code = code;
  }
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_API_MODEL?.trim();

  if (!apiKey || !model) {
    throw new Error("Gemini is not configured.");
  }

  return { ai: new GoogleGenAI({ apiKey }), model };
}

function enforceChatRateLimit(req: Request, res: Response, next: NextFunction) {
  const viewer = getViewer(res);
  const now = Date.now();
  let entry = attempts.get(viewer.id);

  if (!entry || now >= entry.resetAt) {
    entry = { count: 0, resetAt: now + RATE_WINDOW_MS };
  }

  if (entry.count >= MAX_MESSAGES_PER_WINDOW) {
    res.status(429).json({
      error: {
        code: "RATE_LIMITED",
        message: "Too many chat messages. Try again shortly.",
      },
    });
    return;
  }

  entry.count += 1;
  attempts.set(viewer.id, entry);

  if (attempts.size > 1_000) {
    for (const [key, value] of attempts) {
      if (now >= value.resetAt) attempts.delete(key);
    }
  }

  next();
}

function readMessage(req: Request) {
  const body = req.body as Record<string, unknown> | undefined;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ChatRequestError(
      400,
      "INVALID_REQUEST",
      "Request body must be a JSON object.",
    );
  }

  const unknownFields = Object.keys(body).filter((field) => field !== "message");
  if (unknownFields.length > 0) {
    throw new ChatRequestError(
      400,
      "VALIDATION_ERROR",
      "Request validation failed.",
    );
  }

  const rawMessage = body.message;
  if (typeof rawMessage !== "string" || !rawMessage.trim()) {
    throw new ChatRequestError(
      400,
      "VALIDATION_ERROR",
      '"message" must be a non-empty string.',
    );
  }

  const message = rawMessage.trim();
  if (message.length > MAX_MESSAGE_LENGTH) {
    throw new ChatRequestError(
      400,
      "VALIDATION_ERROR",
      `"message" must be at most ${MAX_MESSAGE_LENGTH} characters.`,
    );
  }

  return message;
}

chatRouter.use(requireViewer);

chatRouter.post("/general", enforceChatRateLimit, async (req, res) => {
  try {
    const message = readMessage(req);
    const { ai, model } = getGeminiClient();

    const interactions = await ai.interactions.create({
      model,
      input: message,
    });

    res.send({ message: String(interactions.output_text ?? "") });
  } catch (error) {
    if (error instanceof ChatRequestError) {
      res.status(error.status).json({
        error: { code: error.code, message: error.message },
      });
      return;
    }

    throw error;
  }
});
