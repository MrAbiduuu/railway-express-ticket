import { ObjectId } from "mongodb";
import type { Request, Response } from "express";
import SSLCommerzPayment from "sslcommerz-lts";
import "dotenv/config";
import { bookingsCollection } from "../booking/booking.model.ts";
import paymentService from "./payment.service.ts";

export const getSSLCz = () => {
  const sslcz = new SSLCommerzPayment(
    process.env.SSLCOMMERZ_STORE_ID,
    process.env.SSLCOMMERZ_STORE_PASS,
    process.env.SSLCOMMERZ_STORE_IS_LIVE === "true",
  );
  return sslcz;
};

const getWebOrigin = () =>
  (process.env.WEB_ORIGIN ?? "http://localhost:3000").replace(/\/+$/, "");

const getAllPayments = async (req: Request, res: Response) => {
  const payments = await paymentService.loadAllPayments();
  res.send({
    data: payments,
  });
};

const paymentSuccess = async (req: Request, res: Response) => {
  const { tran_id, val_id } = req.body ?? {};
  const queryBookingId = req.query.bookingId;
  const bookingId =
    typeof queryBookingId === "string" ? queryBookingId : req.body?.bookingId;

  const validationRes = await getSSLCz()
    .validate({ val_id })
    .catch(() => null);

  console.log("After validation", validationRes);

  const isValid =
    validationRes?.status === "VALID" || validationRes?.status === "VALIDATED";

  const redirectQuery = new URLSearchParams();
  if (typeof bookingId === "string" && bookingId) {
    redirectQuery.set("bookingId", bookingId);
  }
  if (typeof tran_id === "string" && tran_id) {
    redirectQuery.set("tran_id", tran_id);
  }

  let updated = false;

  if (isValid && typeof bookingId === "string" && ObjectId.isValid(bookingId)) {
    const now = new Date();
    const result = await bookingsCollection.updateOne(
      { _id: new ObjectId(bookingId) },
      {
        $set: {
          status: "CONFIRMED",
          paymentSucceededAt: now,
          confirmedAt: now,
          updatedAt: now,
        },
      },
    );
    updated = result.matchedCount === 1;
  }

  const resultPath = updated ? "/payment/success" : "/payment/failure";
  const query = redirectQuery.toString();

  res.redirect(`${getWebOrigin()}${resultPath}${query ? `?${query}` : ""}`);
};

const paymentFailure = async (req: Request, res: Response) => {
  const { tran_id } = req.body ?? {};
  const bookingId =
    typeof req.query.bookingId === "string"
      ? req.query.bookingId
      : req.body?.bookingId;

  const redirectQuery = new URLSearchParams();
  if (typeof bookingId === "string" && bookingId) {
    redirectQuery.set("bookingId", bookingId);
  }
  if (typeof tran_id === "string" && tran_id) {
    redirectQuery.set("tran_id", tran_id);
  }

  const query = redirectQuery.toString();

  res.redirect(
    `${getWebOrigin()}/payment/failure${query ? `?${query}` : ""}`,
  );
};

const paymentIpn = async (req: Request, res: Response) => {
  const { val_id, value_a } = req.body ?? {};
  const bookingId =
    typeof req.query.bookingId === "string"
      ? req.query.bookingId
      : (req.body?.bookingId ?? value_a);

  const validationRes = await getSSLCz()
    .validate({ val_id })
    .catch(() => null);

  const isValid =
    validationRes?.status === "VALID" || validationRes?.status === "VALIDATED";

  if (isValid && typeof bookingId === "string" && ObjectId.isValid(bookingId)) {
    const now = new Date();
    await bookingsCollection.updateOne(
      { _id: new ObjectId(bookingId) },
      {
        $set: {
          status: "CONFIRMED",
          paymentSucceededAt: now,
          confirmedAt: now,
          updatedAt: now,
        },
      },
    );
  }

  res.send({ success: isValid });
};

export default {
  getAllPayments,
  paymentSuccess,
  paymentFailure,
  paymentIpn,
};
