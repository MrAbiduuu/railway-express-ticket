import { randomUUID } from "node:crypto";
import { Router, type Request, type Response } from "express";
import { ObjectId } from "mongodb";
import { bookingsCollection } from "../booking/booking.model.ts";
import { getViewer, requirePassenger, requireStaff } from "../identity/session.ts";
import { trainCollection } from "../train/train.model.ts";
import paymentController, { getSSLCz } from "./payment.controller.ts";

export const paymentRouter = Router();

paymentRouter.get("/", requireStaff, paymentController.getAllPayments);

paymentRouter.post("/init", requirePassenger, async (req: Request, res: Response) => {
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

  if (!booking || booking.userId !== getViewer(res).id) {
    res.status(404).send({ success: false, message: "Booking not found." });
    return;
  }

  if (booking.status !== "PENDING_PAYMENT") {
    res.status(409).send({
      success: false,
      message: "This booking is not awaiting payment.",
    });
    return;
  }

  const train = await trainCollection.findOne({ _id: booking.trainId });

  if (!train) {
    res.status(404).send({ success: false, message: "Train not found." });
    return;
  }

  const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim();
  const storePass = process.env.SSLCOMMERZ_STORE_PASS?.trim();
  if (!storeId || !storePass) {
    res.status(500).send({
      success: false,
      message:
        "Payment gateway is not configured (missing SSLCommerz store credentials).",
    });
    return;
  }

  // Fare is stored in minor units (paisa); SSLCommerz expects major units (BDT).
  const total_amount = (train.fare.amountMinor * booking.quantity) / 100;
  const tran_id = booking.providerTransactionId || `TXN-${randomUUID()}`;

  // Browser redirects go to the web app; IPN is a server-to-server call to this API.
  const webOrigin = (process.env.WEB_ORIGIN ?? "http://localhost:3000").replace(
    /\/+$/,
    "",
  );
  const apiBaseUrl = (
    process.env.API_BASE_URL ?? `http://localhost:${process.env.PORT ?? 5000}`
  ).replace(/\/+$/, "");
  const paymentResultQuery = `bookingId=${encodeURIComponent(bookingId)}`;

  const data = {
    total_amount,
    currency: "BDT",
    tran_id, // unique for each API call
    value_a: bookingId, // echoed back by SSLCommerz so the IPN can find the booking
    success_url: `${apiBaseUrl}/api/v1/payments/success?${paymentResultQuery}`,
    fail_url: `${apiBaseUrl}/api/v1/payments/failure?${paymentResultQuery}`,
    cancel_url: `${webOrigin}/payment/cancel?${paymentResultQuery}`,
    ipn_url: `${apiBaseUrl}/api/v1/payments/ipn`,
    shipping_method: "NO",
    num_of_item: 1,
    product_name: "Train Ticket",
    product_category: "Ticket",
    product_profile: "general",
    cus_name: "Trackline Passenger",
    cus_email: "passenger@example.com",
    cus_add1: "Dhaka",
    cus_add2: "Dhaka",
    cus_city: "Dhaka",
    cus_state: "Dhaka",
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone: "01711111111",
    cus_fax: "01711111111",
    ship_name: "Trackline Passenger",
    ship_add1: "Dhaka",
    ship_add2: "Dhaka",
    ship_city: "Dhaka",
    ship_state: "Dhaka",
    ship_postcode: "1000",
    ship_country: "Bangladesh",
  };

  try {
    const apiResponse = (await getSSLCz().init(data)) as
      | {
          GatewayPageURL?: unknown;
          failedreason?: unknown;
          status?: unknown;
          message?: unknown;
          code?: unknown;
        }
      | Error
      | null;

    if (apiResponse instanceof Error) {
      console.error("Payment init exception:", apiResponse.message);
      res.status(502).send({
        success: false,
        message:
          apiResponse.message ||
          "Couldn't start the payment checkout. Please try again.",
      });
      return;
    }

    const gatewayPageURL =
      apiResponse &&
      typeof (apiResponse as { GatewayPageURL?: unknown }).GatewayPageURL ===
        "string"
        ? (apiResponse as { GatewayPageURL: string }).GatewayPageURL.trim()
        : "";

    if (!gatewayPageURL) {
      const failedReason =
        apiResponse &&
        typeof (apiResponse as { failedreason?: unknown }).failedreason === "string"
          ? (apiResponse as { failedreason: string }).failedreason.trim()
          : "";
      const transportMessage =
        apiResponse &&
        typeof (apiResponse as { message?: unknown }).message === "string"
          ? (apiResponse as { message: string }).message.trim()
          : "";
      const reason =
        failedReason ||
        transportMessage ||
        "The payment gateway did not return a checkout URL. Check SSLCommerz credentials and server internet access.";
      console.error("Payment init failed:", {
        bookingId,
        tran_id,
        status: apiResponse && (apiResponse as { status?: unknown }).status,
        reason,
        response: apiResponse,
      });
      res.status(502).send({ success: false, message: reason });
      return;
    }

    res.send({ success: true, url: gatewayPageURL });
  } catch (error) {
    console.error("Payment init error:", error);
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Couldn't start the payment checkout. Please try again.";
    res.status(502).send({ success: false, message });
  }
});
paymentRouter.post("/success", paymentController.paymentSuccess);
paymentRouter.post("/failure", paymentController.paymentFailure);
paymentRouter.post("/ipn", paymentController.paymentIpn);
