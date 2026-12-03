import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

export interface IPayment {
  _id: ObjectId;
  bookingId: ObjectId;
  provider: "SSLCOMMERZ";
  providerTransactionId: string;
  providerValidationId: string | null;
  status: "SUCCEEDED";
  amount: {
    amountMinor: number;
    currency: "BDT";
  };
  receivedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export const paymentsCollection = db.collection<IPayment>("payments");
