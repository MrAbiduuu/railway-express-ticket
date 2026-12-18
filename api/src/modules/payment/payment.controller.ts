import { createHmac, timingSafeEqual } from "node:crypto";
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

const PROVIDER_VERIFY_KEY = "SSLCOMMERZ";

type ProviderNotification = Record<string, unknown>;

type ProviderValidation = {
  status?: unknown;
  tran_id?: unknown;
  val_id?: unknown;
  amount?: unknown;
  currency?: unknown;
};

type VerifiedPayment = {
  booking: IBooking;
  validation: ProviderValidation;
  tranId: string;
  valId: string;
  amountMinor: number;
};

const getProviderCredentials = () => {
  const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim();
  const storePass = process.env.SSLCOMMERZ_STORE_PASS?.trim();

  if (!storeId || !storePass) {
    throw new Error("Missing SSLCommerz store credentials.");
  }

  return { storeId, storePass };
};

export const getSSLCz = () => {
  const { storeId, storePass } = getProviderCredentials();
  const isLive = process.env.SSLCOMMERZ_STORE_IS_LIVE?.trim() === "true";
  return new SSLCommerzPayment(storeId, storePass, isLive);
};

const getWebOrigin = () =>
  (process.env.WEB_ORIGIN ?? "http://localhost:3000").replace(/\/+$/, "");

const isValidObjectId = (value: unknown): value is string =>
  typeof value === "string" && ObjectId.isValid(value);

const readString = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;

const readAmountMinor = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.round(value * 100);
  }

  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return Math.round(parsed * 100);
    }
  }

  return null;
};

const isDuplicateKeyError = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: unknown }).code === 11000;

const isProviderSuccess = (
  validation: ProviderValidation | null,
): validation is ProviderValidation =>
  validation?.status === "VALID" || validation?.status === "VALIDATED";

const sendProviderVerificationFailed = (res: Response) => {
  res.status(401).json({
    error: {
      code: "PROVIDER_VERIFICATION_FAILED",
      message: "Provider verification failed.",
    },
  });
};

const verifyProviderNotification = (body: ProviderNotification) => {
  const { storeId, storePass } = getProviderCredentials();

  const valId = readString(body.val_id);
  const tranId = readString(body.tran_id);
  const amount = readString(body.amount) ?? readString(body.total_amount);
  const currency = readString(body.currency);
  const status = readString(body.status);
  const verifyKey = readString(body.verify_key);
  const signature = readString(body.verify_sign) ?? readString(body.hash);

  if (
    !valId ||
    !tranId ||
    !amount ||
    !currency ||
    !status ||
    verifyKey !== PROVIDER_VERIFY_KEY ||
    !signature
  ) {
    return false;
  }

  const expectedSignature = createHmac("sha512", storePass)
    .update([valId, storeId, tranId, amount, currency, status].join(":"))
    .digest("hex")
    .toUpperCase();

  const receivedSignature = signature.toUpperCase();

  if (expectedSignature.length !== receivedSignature.length) {
    return false;
  }

  return timingSafeEqual(
    Buffer.from(expectedSignature, "utf8"),
    Buffer.from(receivedSignature, "utf8"),
  );
};

const getExpectedAmountMinor = async (booking: IBooking) => {
  const train = await trainCollection.findOne({ _id: booking.trainId });
  if (!train) return null;
  return train.fare.amountMinor * booking.quantity;
};

const validateProviderPayment = async (
  body: ProviderNotification,
): Promise<VerifiedPayment | null> => {
  const valId = readString(body.val_id);
  const notificationTranId = readString(body.tran_id);

  if (!valId || !notificationTranId) return null;

  const validation = (await getSSLCz()
    .validate({ val_id: valId })
    .catch((error: unknown) => {
      console.error("SSLCommerz validation failed:", error);
      return null;
    })) as ProviderValidation | null;

  if (!isProviderSuccess(validation)) return null;

  const validatedTranId = readString(validation.tran_id);
  if (!validatedTranId || validatedTranId !== notificationTranId) {
    return null;
  }

  const validatedValId = readString(validation.val_id);
  if (validatedValId && validatedValId !== valId) {
    return null;
  }

  const currency = readString(validation.currency) ?? readString(body.currency);
  if (currency && currency.toUpperCase() !== "BDT") {
    return null;
  }

  // Correlation is derived from the provider transaction id, never from a
  // client-supplied booking id.
  const booking = await bookingsCollection.findOne({
    providerTransactionId: validatedTranId,
  });

  if (!booking) return null;

  const expectedAmountMinor = await getExpectedAmountMinor(booking);
  const reportedAmountMinor = readAmountMinor(
    validation.amount ?? body.amount ?? body.total_amount,
  );

  if (
    expectedAmountMinor === null ||
    reportedAmountMinor === null ||
    reportedAmountMinor !== expectedAmountMinor
  ) {
    return null;
  }

  return {
    booking,
    validation,
    tranId: validatedTranId,
    valId,
    amountMinor: expectedAmountMinor,
  };
};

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

    await session.withTransaction(
      async () => {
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
      },
      {
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
        maxCommitTimeMS: 10_000,
      },
    );

    return outcome;
  } finally {
    await session.endSession();
  }
}

const readSuppliedBookingId = (req: Request, body: ProviderNotification) =>
  readString(req.query.bookingId) ??
  readString(body.bookingId) ??
  readString(body.value_a);

const matchesSuppliedBooking = (
  suppliedBookingId: string | null,
  verified: VerifiedPayment,
) =>
  !suppliedBookingId ||
  suppliedBookingId === verified.booking._id.toHexString();

const paymentSuccess = async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as ProviderNotification;

  if (!verifyProviderNotification(body)) {
    sendProviderVerificationFailed(res);
    return;
  }

  const suppliedBookingId = readSuppliedBookingId(req, body);
  const suppliedTranId = readString(body.tran_id);
  const verified = await validateProviderPayment(body);

  let outcome: "CONFIRMED" | "PAID_UNCONFIRMED" | "NO_OP" | "FAILED" = "FAILED";
  let outcomeBookingId = suppliedBookingId;

  if (
    verified &&
    matchesSuppliedBooking(suppliedBookingId, verified) &&
    (!suppliedTranId || suppliedTranId === verified.tranId)
  ) {
    outcomeBookingId = verified.booking._id.toHexString();
    outcome = await confirmBookingPayment({
      bookingId: outcomeBookingId,
      tranId: verified.tranId,
      valId: verified.valId,
      amountMinor: verified.amountMinor,
    }).catch((error: unknown) => {
      console.error("Payment confirmation failed:", error);
      return "FAILED";
    });

    // Duplicate callbacks show the already-final booking state.
    if (outcome === "NO_OP" || outcome === "FAILED") {
      const booking = await bookingsCollection.findOne({
        _id: new ObjectId(outcomeBookingId),
      });
      if (booking?.status === "CONFIRMED") outcome = "CONFIRMED";
      if (booking?.status === "PAID_UNCONFIRMED") outcome = "PAID_UNCONFIRMED";
    }
  }

  const redirectQuery = new URLSearchParams();
  if (outcomeBookingId) redirectQuery.set("bookingId", outcomeBookingId);
  if (suppliedTranId) redirectQuery.set("tran_id", suppliedTranId);

  const resultPath =
    outcome === "CONFIRMED" || outcome === "PAID_UNCONFIRMED"
      ? "/payment/success"
      : "/payment/failure";
  const query = redirectQuery.toString();
  res.redirect(`${getWebOrigin()}${resultPath}${query ? `?${query}` : ""}`);
};

const paymentFailure = async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as ProviderNotification;
  const bookingId = readSuppliedBookingId(req, body);
  const tranId = readString(body.tran_id);

  const redirectQuery = new URLSearchParams();
  if (bookingId) redirectQuery.set("bookingId", bookingId);
  if (tranId) redirectQuery.set("tran_id", tranId);

  const query = redirectQuery.toString();
  res.redirect(`${getWebOrigin()}/payment/failure${query ? `?${query}` : ""}`);
};

const paymentIpn = async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as ProviderNotification;

  if (!verifyProviderNotification(body)) {
    sendProviderVerificationFailed(res);
    return;
  }

  const suppliedBookingId = readSuppliedBookingId(req, body);
  const verified = await validateProviderPayment(body);

  if (
    !verified ||
    !matchesSuppliedBooking(suppliedBookingId, verified)
  ) {
    res.status(200).send({ received: true, processed: false });
    return;
  }

  const outcome = await confirmBookingPayment({
    bookingId: verified.booking._id.toHexString(),
    tranId: verified.tranId,
    valId: verified.valId,
    amountMinor: verified.amountMinor,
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
