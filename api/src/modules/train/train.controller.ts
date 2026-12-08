import type { Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";

import { auth } from "../identity/auth.ts";
import trainService, { TrainError, type TrainActor } from "./train.service.ts";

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
) {
  res.status(status).json({ error: { code, message } });
}

async function requireStaff(
  req: Request,
  res: Response,
): Promise<TrainActor | null> {
  const session = await getSession(req);

  if (!session) {
    sendError(res, 401, "UNAUTHENTICATED", "Sign in to manage trains.");
    return null;
  }

  const role = session.user.role;

  if (role !== "OPERATOR" && role !== "ADMIN") {
    sendError(
      res,
      403,
      "FORBIDDEN",
      "Only operators and administrators can create trains.",
    );
    return null;
  }

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role,
  };
}

async function requireAdmin(
  req: Request,
  res: Response,
): Promise<TrainActor | null> {
  const session = await getSession(req);

  if (!session) {
    sendError(res, 401, "UNAUTHENTICATED", "Sign in to manage trains.");
    return null;
  }

  if (session.user.role !== "ADMIN") {
    sendError(res, 403, "FORBIDDEN", "Only administrators can edit trains.");
    return null;
  }

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: session.user.role,
  };
}

function readBody(req: Request): Record<string, unknown> {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    throw new TrainError(
      400,
      "VALIDATION_ERROR",
      "Request body must be a JSON object.",
    );
  }

  return req.body as Record<string, unknown>;
}

function handleError(res: Response, error: unknown) {
  if (error instanceof TrainError) {
    sendError(res, error.status, error.code, error.message);
    return;
  }

  console.error(error);
  sendError(res, 500, "INTERNAL_ERROR", "Something went wrong.");
}

function firstQueryValue(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return undefined;
}

export const getAllTrains = async (req: Request, res: Response) => {
  const passengersValue = firstQueryValue(req.query.passengers);
  const passengers = passengersValue ? Number(passengersValue) : undefined;

  const trains = await trainService.loadAllTrains({
    from: firstQueryValue(req.query.from),
    to: firstQueryValue(req.query.to),
    date: firstQueryValue(req.query.date),
    passengers: Number.isFinite(passengers) ? passengers : undefined,
  });
  res.send({
    data: trains,
  });
};

export const getTrainById = async (req: Request, res: Response) => {
  try {
    const train = await trainService.getTrain(String(req.params.trainId));
    res.send({ data: train });
  } catch (error) {
    handleError(res, error);
  }
};

export const createTrain = async (req: Request, res: Response) => {
  const actor = await requireStaff(req, res);

  if (!actor) {
    return;
  }

  try {
    const train = await trainService.createTrain(readBody(req), actor);
    res.status(201).send({ data: train });
  } catch (error) {
    handleError(res, error);
  }
};

export const updateTrain = async (req: Request, res: Response) => {
  const admin = await requireAdmin(req, res);

  if (!admin) {
    return;
  }

  try {
    const train = await trainService.updateTrain(
      String(req.params.trainId),
      readBody(req),
    );
    res.send({ data: train });
  } catch (error) {
    handleError(res, error);
  }
};

export default {
  getAllTrains,
  getTrainById,
  createTrain,
  updateTrain,
};
