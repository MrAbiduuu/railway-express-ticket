import { ObjectId } from "mongodb";
import type { Request, Response } from "express";
// @ts-ignore - sslcommerz-lts ships without type declarations
import SSLCommerzPayment from "sslcommerz-lts";
import "dotenv/config";
import { client } from "../../config/db.ts";
import { bookingsCollection, type IBooking } from "../booking/booking.model.ts";
import { trainCollection } from "../train/train.model.ts";
import { paymentsCollection } from "./payment.model.ts";
import paymentService from "./payment.service.ts";

export const getSSLCz = () => {
  const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim();
  const storePass = process.env.SSLCOMMERZ_STORE_PASS?.trim();
  if (!storeId || !storePass) {
    throw new Error("Missing SSLCommerz store credentials.");
  }
  const isLive = process.env.SSLCOMMERZ_STORE_IS_LIVE?.trim() === "true";
  return new SSLCommerzPayment(storeId, storePass, isLive);
};

const getWebOrigin = () =>
  (process.env.WEB_ORIGIN ?? "http://localhost:3000").replace(/\/+$/, "");

const isValidObjectId = (value: unknown): value is string =>
  typeof value === "string" && ObjectId.isValid(value);

const readString = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;

const isDuplicateKeyError = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: unknown }).code === 11000;

type ProviderValidation = {
  status?: unknown;
  tran_id?: unknown;
  val_id?: unknown;
  amount?: unknown;
  currency?: unknown;
};

const isProviderSuccess = (validation: ProviderValidation | null) =>
  validation?.status === "VALID" || validation?.status === "VALIDATED";

const getAllPayments = async (req: Request, res: Response) => {
  const payments = await paymentService.loadAllPayments();
  res.send({
    data: payments,
  });
};

async function confirmBookingPayment(input: {
  bookingId: string;
  tranId: string;
  valId: string;
  amountMinor: number;
}): Promise<"CONFIRMED" | "PAID_UNCONFIRMED" | "NO_OP"> {
  const bookingObjectId = new ObjectId(input.bookingId);
  const existingPayment = await paymentsCollection.findOne({
    providerTransactionId: input.tranId,
  });
  if (existingPayment) return "NO_OP";

  const booking = await bookingsCollection.findOne({ _id: bookingObjectId });
  if (!booking) return "NO_OP";
  if (booking.status !== "PENDING_PAYMENT") return "NO_OP";

  const session = client.startSession();
  try {
    let outcome: "CONFIRMED" | "PAID_UNCONFIRMED" | "NO_OP" = "NO_OP";

    await session.withTransaction(async () => {
      outcome = "NO_OP";
      const current = await bookingsCollection.findOne(
        { _id: bookingObjectId },
        { session },
      );
      if (!current || current.status !== "PENDING_PAYMENT") {
        return;
      }

      const now = new Date();
      try {
        await paymentsCollection.insertOne(
          {
            _id: new ObjectId(),
            bookingId: current._id,
            provider: "SSLCOMMERZ",
            providerTransactionId: input.tranId,
            providerValidationId: input.valId,
            status: "SUCCEEDED",
            amount: { amountMinor: input.amountMinor, currency: "BDT" },
            receivedAt: now,
            createdAt: now,
            updatedAt: now,
          },
          { session },
        );
      } catch (error) {
        if (isDuplicateKeyError(error)) {
          outcome = "NO_OP";
          return;
        }
        throw error;
      }

      // Atomic capacity decision: only increment when seats remain.
      const reserved = await trainCollection.findOneAndUpdate(
        {
          _id: current.trainId,
          $expr: {
            $lte: [{ $add: ["$confirmedCount", current.quantity] }, "$capacity"],
          },
        },
        { $inc: { confirmedCount: current.quantity } },
        { session, returnDocument: "after" },
      );

      if (reserved) {
        const bookingReference = `TKT-${Date.now().toString(36).toUpperCase()}-${current._id
          .toHexString()
          .slice(-6)
          .toUpperCase()}`;
        await bookingsCollection.updateOne(
          { _id: current._id, status: "PENDING_PAYMENT" },
          {
            $set: {
              status: "CONFIRMED",
              bookingReference,
              paymentSucceededAt: now,
              confirmedAt: now,
              totalPaid: { amountMinor: input.amountMinor, currency: "BDT" },
              refundNotice: null,
              updatedAt: now,
            },
          },
          { session },
        );
        outcome = "CONFIRMED";
        return;
      }

      // Capacity insufficient at verified payment success: record the paid-unconfirmed
      // outcome. The exact refund message is rendered from the approved constant.
      await bookingsCollection.updateOne(
        { _id: current._id, status: "PENDING_PAYMENT" },
        {
          $set: {
            status: "PAID_UNCONFIRMED",
            paymentSucceededAt: now,
            totalPaid: { amountMinor: input.amountMinor, currency: "BDT" },
            refundNotice: { code: "REFUND_48H", shownAt: now },
            updatedAt: now,
          },
        },
        { session },
      );
      outcome = "PAID_UNCONFIRMED";
    });

    return outcome;
  } finally {
    await session.endSession();
  }
}

const resolveAmountMinor = async (
  booking: IBooking,
  validation: ProviderValidation | null,
) => {
  const raw = validation?.amount;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.round(raw * 100);
  }
  if (typeof raw === "string" && raw.trim() && !Number.isNaN(Number(raw))) {
    return Math.round(Number(raw) * 100);
  }
  const train = await trainCollection.findOne({ _id: booking.trainId });
  if (train) return train.fare.amountMinor * booking.quantity;
  return null;
};

const paymentSuccess = async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const bookingId =
    readString(req.query.bookingId) ?? readString(body.bookingId) ?? readString(body.value_a);
  const tranId = readString(body.tran_id);
  const valId = readString(body.val_id);

  const redirectQuery = new URLSearchParams();
  if (bookingId) redirectQuery.set("bookingId", bookingId);
  if (tranId) redirectQuery.set("tran_id", tranId);

  let outcome: "CONFIRMED" | "PAID_UNCONFIRMED" | "NO_OP" | "FAILED" = "FAILED";

  if (bookingId && isValidObjectId(bookingId) && valId) {
    const validationRes = (await getSSLCz()
      .validate({ val_id: valId })
      .catch((error: unknown) => {
        console.error("SSLCommerz validation failed:", error);
        return null;
      })) as ProviderValidation | null;

    if (isProviderSuccess(validationRes)) {
      const booking = await bookingsCollection.findOne({ _id: new ObjectId(bookingId) });
      if (booking) {
        const amountMinor = await resolveAmountMinor(booking, validationRes);
        const providerTranId = readString(validationRes?.tran_id) ?? tranId ?? booking.providerTransactionId;
        if (amountMinor !== null && providerTranId) {
          outcome = await confirmBookingPayment({
            bookingId,
            tranId: providerTranId,
            valId,
            amountMinor,
          }).catch((error: unknown) => {
            console.error("Payment confirmation failed:", error);
            return "FAILED";
          });
        }
      }
    }
  }

  // For duplicate callbacks, show success page when the booking is already confirmed.
  if (outcome === "NO_OP" && bookingId && isValidObjectId(bookingId)) {
    const booking = await bookingsCollection.findOne({ _id: new ObjectId(bookingId) });
    if (booking?.status === "CONFIRMED") outcome = "CONFIRMED";
    if (booking?.status === "PAID_UNCONFIRMED") outcome = "PAID_UNCONFIRMED";
  }

  const resultPath =
    outcome === "CONFIRMED" || outcome === "PAID_UNCONFIRMED"
      ? "/payment/success"
      : "/payment/failure";
  const query = redirectQuery.toString();
  res.redirect(`${getWebOrigin()}${resultPath}${query ? `?${query}` : ""}`);
};

const paymentFailure = async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const bookingId =
    readString(req.query.bookingId) ?? readString(body.bookingId) ?? readString(body.value_a);
  const tranId = readString(body.tran_id);

  const redirectQuery = new URLSearchParams();
  if (bookingId) redirectQuery.set("bookingId", bookingId);
  if (tranId) redirectQuery.set("tran_id", tranId);

  const query = redirectQuery.toString();
  res.redirect(`${getWebOrigin()}/payment/failure${query ? `?${query}` : ""}`);
};

const paymentIpn = async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const bookingId =
    readString(req.query.bookingId) ?? readString(body.bookingId) ?? readString(body.value_a);
  const tranId = readString(body.tran_id);
  const valId = readString(body.val_id);

  if (!bookingId || !isValidObjectId(bookingId) || !valId) {
    res.status(200).send({ received: true, processed: false });
    return;
  }

  const validationRes = (await getSSLCz()
    .validate({ val_id: valId })
    .catch((error: unknown) => {
      console.error("SSLCommerz IPN validation failed:", error);
      return null;
    })) as ProviderValidation | null;

  if (!isProviderSuccess(validationRes)) {
    res.status(200).send({ received: true, processed: false });
    return;
  }

  const booking = await bookingsCollection.findOne({ _id: new ObjectId(bookingId) });
  if (!booking) {
    res.status(200).send({ received: true, processed: false });
    return;
  }

  const amountMinor = await resolveAmountMinor(booking, validationRes);
  const providerTranId = readString(validationRes?.tran_id) ?? tranId ?? booking.providerTransactionId;
  if (amountMinor === null || !providerTranId) {
    res.status(200).send({ received: true, processed: false });
    return;
  }

  const outcome = await confirmBookingPayment({
    bookingId,
    tranId: providerTranId,
    valId,
    amountMinor,
  }).catch((error: unknown) => {
    console.error("IPN confirmation failed:", error);
    return "FAILED" as const;
  });

  res.status(200).send({
    received: true,
    processed: outcome === "CONFIRMED" || outcome === "PAID_UNCONFIRMED" || outcome === "NO_OP",
  });
};

export default {
  getAllPayments,
  paymentSuccess,
  paymentFailure,
  paymentIpn,
};
