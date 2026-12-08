import { ObjectId } from "mongodb";

import { db } from "../../config/db.ts";

export type BookingStatus = "PENDING_PAYMENT" | "CONFIRMED" | "PAID_UNCONFIRMED";

export type BookingMoney = {
  amountMinor: number;
  currency: "BDT";
};

export type BookingTicket = {
  passengerName: string;
};

export type BookingRefundNotice = {
  code: "REFUND_48H";
  shownAt: Date;
};

export interface IBooking {
  _id: ObjectId;
  userId: string;
  trainId: ObjectId;
  providerTransactionId: string;
  status: BookingStatus;
  quantity: number;
  tickets: BookingTicket[];
  totalPaid: BookingMoney | null;
  bookingReference: string | null;
  paymentSucceededAt: Date | null;
  confirmedAt: Date | null;
  refundNotice: BookingRefundNotice | null;
  createdAt: Date;
  updatedAt: Date;
}

export const bookingsCollection = db.collection<IBooking>("bookings");
