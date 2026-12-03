import { Router, type Request, type Response } from "express";
import app from "../../app.ts";
import paymentController from "./payment.controller.ts";

export const paymentRouter = Router();

paymentRouter.get("/", paymentController.getAllPayments);
