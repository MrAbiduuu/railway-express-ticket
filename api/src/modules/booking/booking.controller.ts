import type { Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";

import { auth } from "../identity/auth.ts";
import bookingService, {
  BookingError,
  type BookingActor,
  type BookingValidationIssue,
} from "./booking.service.ts";

async function getSession(req: Request) {
  return auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });
}

function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  issues?: BookingValidationIssue[],
) {
  const error: {
    code: string;
    message: string;
    issues?: BookingValidationIssue[];
  } = { code, message };

  if (issues) {
    error.issues = issues;
  }

  res.status(status).json({ error });
}

async function requirePassenger(
  req: Request,
  res: Response,
): Promise<BookingActor | null> {
  const session = await getSession(req);

  if (!session) {
    sendError(res, 401, "UNAUTHENTICATED", "Sign in to create a booking.");
    return null;
  }

  if (session.user.role !== "PASSENGER") {
    sendError(res, 403, "FORBIDDEN", "Only passengers can create bookings.");
    return null;
  }

  return {
    id: session.user.id,
  };
}

function readBody(req: Request): Record<string, unknown> {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    throw new BookingError(
      400,
      "INVALID_REQUEST",
      "Request body must be a JSON object.",
    );
  }

  return req.body as Record<string, unknown>;
}

function handleError(res: Response, error: unknown) {
  if (error instanceof BookingError) {
    sendError(res, error.status, error.code, error.message, error.issues);
    return;
  }

  console.error(error);
  sendError(res, 500, "INTERNAL_ERROR", "Something went wrong.");
}

export const createBooking = async (req: Request, res: Response) => {
  const actor = await requirePassenger(req, res);

  if (!actor) {
    return;
  }

  try {
    const booking = await bookingService.createBooking(readBody(req), actor);
    res.status(201).send(bookingService.toPublicBooking(booking));
  } catch (error) {
    handleError(res, error);
  }
};

export default {
  createBooking,
};
