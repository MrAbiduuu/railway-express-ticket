import { Router } from "express";
import { requireStaff } from "../identity/session.ts";
import bookingController from "./booking.controller.ts";
import { bookingsCollection } from "./booking.model.ts";

export const bookingRouter = Router();

// Passenger creates a booking. The owner is derived from the session.
bookingRouter.post("/", bookingController.createBooking);

// Passengers list only their own bookings; staff list every booking.
bookingRouter.get("/", bookingController.listBookings);

bookingRouter.get("/agg", requireStaff, async (req, res) => {
  const pipeline = [
    {
      $addFields: {
        userObjectId: {
          $toObjectId: "$userId",
        },
      },
    },
    {
      $lookup: {
        from: "user",
        localField: "userObjectId",
        foreignField: "_id",
        as: "user",
      },
    },
    {
      $unwind: {
        path: "$user",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $addFields: {
        trainObjectId: {
          $toObjectId: "$trainId",
        },
      },
    },
    {
      $lookup: {
        from: "trains",
        localField: "trainObjectId",
        foreignField: "_id",
        as: "train",
      },
    },
    {
      $unwind: {
        path: "$train",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $project: {
        _id: 1,
        userId: 1,
        userName: "$user.name",
        trainId: 1,
        trainObjectId: 1,
        providerTransactionId: 1,
        status: 1,
        quantity: 1,
        tickets: 1,
        totalPaid: 1,
        bookingReference: 1,
        paymentSucceededAt: 1,
        confirmedAt: 1,
        refundNotice: 1,
        createdAt: 1,
        updatedAt: 1,
        trainName: "$train.name",
      },
    },
  ];

  const result = await bookingsCollection.aggregate(pipeline).toArray();
  res.send(result);
});

// Staff list every booking made for one train.
bookingRouter.get("/train/:trainId", bookingController.listTrainBookings);

// Passenger can read only their own booking; staff can read any booking.
bookingRouter.get("/:bookingId", bookingController.getBooking);
