import { Router } from "express";
import adminController from "./admin.controller.ts";

export const adminRouter = Router();

adminRouter.get("/summary", adminController.getDashboardSummary);
adminRouter.get("/users", adminController.listUsers);
adminRouter.patch("/users/:userId/role", adminController.changeUserRole);
