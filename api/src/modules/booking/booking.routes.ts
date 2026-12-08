import { Router } from "express";
import bookingController from "./booking.controller.ts";

export const bookingRouter = Router();

// Passenger-only. The owner is derived from the session, never from the body.
bookingRouter.post("/", bookingController.createBooking);
