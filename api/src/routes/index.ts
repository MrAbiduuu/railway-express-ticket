import { Router } from "express";
import { adminRouter } from "../modules/admin/admin.routes.ts";
import { bookingRouter } from "../modules/booking/booking.routes.ts";
import { trainRouter } from "../modules/train/train.routes.ts";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { paymentRouter } from "../modules/payment/payment.route.ts";

const router = Router();
router.use("/trains", trainRouter);
router.use("/bookings", bookingRouter);
router.use("/payments", paymentRouter);
router.use("/availability", availabilityRouter);
router.use("/admin", adminRouter);

export default router;
