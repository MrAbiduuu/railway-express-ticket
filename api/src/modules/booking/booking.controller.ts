import type { Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";

import { auth } from "../identity/auth.ts";
import bookingService, {
  BookingError,
  type BookingActor,
  type BookingValidationIssue,
  type BookingViewer,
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

async function requireViewer(
  req: Request,
  res: Response,
): Promise<BookingViewer | null> {
  const session = await getSession(req);

  if (!session) {
    sendError(res, 401, "UNAUTHENTICATED", "Sign in to view bookings.");
    return null;
  }

  const role = session.user.role;

  if (role !== "PASSENGER" && role !== "OPERATOR" && role !== "ADMIN") {
    sendError(res, 403, "FORBIDDEN", "Your account role is not permitted.");
    return null;
  }

  return {
    id: session.user.id,
    role,
  };
}

async function requirePassenger(
  req: Request,
  res: Response,
): Promise<BookingActor | null> {
  const viewer = await requireViewer(req, res);

  if (!viewer) {
    return null;
  }

  if (viewer.role !== "PASSENGER") {
    sendError(res, 403, "FORBIDDEN", "Only passengers can create bookings.");
    return null;
  }

  return {
    id: viewer.id,
  };
}

async function requireStaff(
  req: Request,
  res: Response,
): Promise<BookingViewer | null> {
  const viewer = await requireViewer(req, res);

  if (!viewer) {
    return null;
  }

  if (viewer.role !== "OPERATOR" && viewer.role !== "ADMIN") {
    sendError(res, 403, "FORBIDDEN", "Only staff can view train bookings.");
    return null;
  }

  return viewer;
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

export const listBookings = async (req: Request, res: Response) => {
  const viewer = await requireViewer(req, res);

  if (!viewer) {
    return;
  }

  try {
    const bookings = await bookingService.loadBookings(viewer);
    res.send({ data: bookings.map(bookingService.toPublicBooking) });
  } catch (error) {
    handleError(res, error);
  }
};

export const listTrainBookings = async (req: Request, res: Response) => {
  const viewer = await requireStaff(req, res);

  if (!viewer) {
    return;
  }

  try {
    const bookings = await bookingService.loadBookingsForTrain(
      String(req.params.trainId),
    );
    res.send({ data: bookings.map(bookingService.toPublicBooking) });
  } catch (error) {
    handleError(res, error);
  }
};

export const getBooking = async (req: Request, res: Response) => {
  const viewer = await requireViewer(req, res);

  if (!viewer) {
    return;
  }

  try {
    const booking = await bookingService.getBooking(
      String(req.params.bookingId),
      viewer,
    );
    res.send(bookingService.toPublicBooking(booking));
  } catch (error) {
    handleError(res, error);
  }
};

export default {
  createBooking,
  listBookings,
  listTrainBookings,
  getBooking,
};
