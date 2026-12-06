import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

export interface ITrain {
  _id: ObjectId;
  name: string;
  number: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  timezone: "Asia/Dhaka";
  fare: {
    amountMinor: number;
    currency: "BDT";
  };
  capacity: 100;
  confirmedCount: number;
  createdBy: ObjectId;
  createdByName: string;
  createdByEmail: string;
  createdAt: Date;
  updatedAt: Date;
}

export const trainCollection = db.collection<ITrain>("trains");
