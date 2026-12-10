import { randomUUID } from "node:crypto";
import { Router, type Request, type Response } from "express";
import { ObjectId } from "mongodb";
import { bookingsCollection } from "../booking/booking.model.ts";
import { trainCollection } from "../train/train.model.ts";
import paymentController, { getSSLCz } from "./payment.controller.ts";
export const paymentRouter = Router();

paymentRouter.get("/", paymentController.getAllPayments);

paymentRouter.post("/init", async (req: Request, res: Response) => {
  const { bookingId } = req.body ?? {};

  if (typeof bookingId !== "string" || !ObjectId.isValid(bookingId)) {
    res.status(400).send({
      success: false,
      message: "A valid bookingId is required.",
    });
    return;
  }

  const booking = await bookingsCollection.findOne({
    _id: new ObjectId(bookingId),
  });

  if (!booking) {
    res.status(404).send({ success: false, message: "Booking not found." });
    return;
  }

  const train = await trainCollection.findOne({ _id: booking.trainId });

  if (!train) {
    res.status(404).send({ success: false, message: "Train not found." });
    return;
  }

  // Fare is stored in minor units (paisa); SSLCommerz expects major units (BDT).
  const total_amount = (train.fare.amountMinor * booking.quantity) / 100;
  const tran_id = `TXN-${randomUUID()}`;

  // Browser redirects go to the web app; IPN is a server-to-server call to this API.
  const webOrigin = (process.env.WEB_ORIGIN ?? "http://localhost:3000").replace(
    /\/+$/,
    "",
  );
  const apiBaseUrl = (
    process.env.API_BASE_URL ?? `http://localhost:${process.env.PORT ?? 5000}`
  ).replace(/\/+$/, "");
  const paymentResultQuery = `bookingId=${encodeURIComponent(bookingId)}`;

  console.log("Payment init:", {
    bookingId,
    total_amount,
    tran_id,
    success_url: `${apiBaseUrl}/api/v1/payments/success?${paymentResultQuery}`,
    ipn_url: `${apiBaseUrl}/api/v1/payments/ipn`,
  });

  const data = {
    total_amount,
    currency: "BDT",
    tran_id, // unique for each API call
    value_a: bookingId, // echoed back by SSLCommerz so the IPN can find the booking
    success_url: `${apiBaseUrl}/api/v1/payments/success?${paymentResultQuery}`,
    fail_url: `${apiBaseUrl}/api/v1/payments/failure?${paymentResultQuery}`,
    cancel_url: `${webOrigin}/payment/cancel?${paymentResultQuery}`,
    ipn_url: `${apiBaseUrl}/api/v1/payments/ipn`,
    shipping_method: "Courier",
    product_name: "Computer.",
    product_category: "Electronic",
    product_profile: "general",
    cus_name: "Customer Name",
    cus_email: "customer@example.com",
    cus_add1: "Dhaka",
    cus_add2: "Dhaka",
    cus_city: "Dhaka",
    cus_state: "Dhaka",
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone: "01711111111",
    cus_fax: "01711111111",
    ship_name: "Customer Name",
    ship_add1: "Dhaka",
    ship_add2: "Dhaka",
    ship_city: "Dhaka",
    ship_state: "Dhaka",
    ship_postcode: 1000,
    ship_country: "Bangladesh",
  };

  getSSLCz()
    .init(data)
    .then((apiResponse) => {
      // Redirect the user to payment gateway
      let GatewayPageURL = apiResponse.GatewayPageURL;
      res.send({
        success: true,
        url: GatewayPageURL,
      });
      console.log("Redirecting to: ", GatewayPageURL);
    });
});
paymentRouter.post("/success", paymentController.paymentSuccess);
paymentRouter.post("/failure", paymentController.paymentFailure);
paymentRouter.post("/ipn", paymentController.paymentIpn);
