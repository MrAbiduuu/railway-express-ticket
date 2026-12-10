import { Router } from "express";
import bookingController from "./booking.controller.ts";

export const bookingRouter = Router();

// Passenger creates a booking. The owner is derived from the session.
bookingRouter.post("/", bookingController.createBooking);

// Passengers list only their own bookings; staff list every booking.
bookingRouter.get("/", bookingController.listBookings);

// Passenger can read only their own booking; staff can read any booking.
bookingRouter.get("/:bookingId", bookingController.getBooking);
