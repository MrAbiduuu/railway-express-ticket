import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";

import { auth } from "./auth.ts";

const USER_ROLES = ["PASSENGER", "OPERATOR", "ADMIN"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export type SessionViewer = {
  id: string;
  role: UserRole;
};

export async function getSession(req: Request) {
  return auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });
}

function readRole(value: unknown): UserRole | null {
  if (
    typeof value === "string" &&
    (USER_ROLES as readonly string[]).includes(value)
  ) {
    return value as UserRole;
  }

  return null;
}

function sendError(res: Response, status: number, code: string, message: string) {
  res.status(status).json({ error: { code, message } });
}

async function loadViewer(
  req: Request,
  res: Response,
): Promise<SessionViewer | null> {
  const session = await getSession(req);

  if (!session) {
    sendError(res, 401, "UNAUTHENTICATED", "Sign in to continue.");
    return null;
  }

  const role = readRole(session.user.role);

  if (!role) {
    sendError(res, 403, "FORBIDDEN", "Your account role is not permitted.");
    return null;
  }

  return { id: session.user.id, role };
}

export async function requireViewer(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const viewer = await loadViewer(req, res);

  if (!viewer) return;

  res.locals.viewer = viewer;
  next();
}

export async function requirePassenger(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const viewer = await loadViewer(req, res);

  if (!viewer) return;

  if (viewer.role !== "PASSENGER") {
    sendError(res, 403, "FORBIDDEN", "Only passengers can perform this action.");
    return;
  }

  res.locals.viewer = viewer;
  next();
}

export async function requireStaff(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const viewer = await loadViewer(req, res);

  if (!viewer) return;

  if (viewer.role !== "OPERATOR" && viewer.role !== "ADMIN") {
    sendError(res, 403, "FORBIDDEN", "Only staff can perform this action.");
    return;
  }

  res.locals.viewer = viewer;
  next();
}

export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const viewer = await loadViewer(req, res);

  if (!viewer) return;

  if (viewer.role !== "ADMIN") {
    sendError(res, 403, "FORBIDDEN", "Only administrators can perform this action.");
    return;
  }

  res.locals.viewer = viewer;
  next();
}

export function getViewer(res: Response): SessionViewer {
  const viewer = res.locals.viewer as SessionViewer | undefined;

  if (!viewer) {
    throw new Error("Session guard did not populate the viewer.");
  }

  return viewer;
}
