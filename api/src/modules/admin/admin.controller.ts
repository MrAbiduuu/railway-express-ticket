import type { Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";

import { auth } from "../identity/auth.ts";
import adminService, {
  AdminRoleChangeError,
  isUserRole,
} from "./admin.service.ts";

async function getSession(req: Request) {
  return auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });
}

async function requireSession(req: Request, res: Response) {
  const session = await getSession(req);

  if (!session) {
    res.status(401).json({
      error: {
        code: "UNAUTHENTICATED",
        message: "Sign in to manage users and roles.",
      },
    });
    return null;
  }

  return session;
}

async function requireAdmin(req: Request, res: Response) {
  const session = await requireSession(req, res);

  if (!session) {
    return null;
  }

  if (session.user.role !== "ADMIN") {
    res.status(403).json({
      error: {
        code: "FORBIDDEN",
        message: "Only administrators can manage users and roles.",
      },
    });
    return null;
  }

  return session;
}

const listUsers = async (req: Request, res: Response) => {
  const session = await requireAdmin(req, res);

  if (!session) {
    return;
  }

  const users = await adminService.listUsers();

  res.json({ data: users });
};

const getDashboardSummary = async (req: Request, res: Response) => {
  const session = await requireAdmin(req, res);

  if (!session) {
    return;
  }

  try {
    const summary = await adminService.getDashboardSummary();
    res.json({ data: summary });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong.",
      },
    });
  }
};

const changeUserRole = async (req: Request, res: Response) => {
  const session = await requireAdmin(req, res);

  if (!session) {
    return;
  }

  const userId = req.params.userId;

  if (typeof userId !== "string" || userId.length === 0) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "A user id is required.",
      },
    });
    return;
  }

  const role = req.body?.role;

  if (!isUserRole(role)) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Role must be PASSENGER, OPERATOR, or ADMIN.",
      },
    });
    return;
  }

  try {
    const user = await adminService.changeUserRole(userId, role);

    if (!user) {
      res.status(404).json({
        error: {
          code: "NOT_FOUND",
          message: "User not found.",
        },
      });
      return;
    }

    res.json({ data: user });
  } catch (error) {
    if (error instanceof AdminRoleChangeError) {
      res.status(error.status).json({
        error: {
          code: error.code,
          message: error.message,
        },
      });
      return;
    }

    throw error;
  }
};

export default { listUsers, getDashboardSummary, changeUserRole };
