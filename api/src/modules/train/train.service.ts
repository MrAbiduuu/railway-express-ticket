import type { Request } from "express";
import type { ITrain } from "./train.model.ts";

const loadAllTrains = async (): Promise<ITrain[]> => {
  return faketrains;
};

export default { loadAllTrains };

const faketrains: ITrain[] = [
  {
    _id: "674abc123456789012345001",
    name: "Subarna Express",
    number: "701",
    origin: "Dhaka",
    destination: "Chattogram",
    departureTime: "07:00",
    arrivalTime: "12:00",
    timezone: "Asia/Dhaka",
    fare: {
      amountMinor: 45000,
      currency: "BDT",
    },
    capacity: 100,
    confirmedCount: 35,
    createdAt: "2026-12-01T06:00:00.000Z",
    updatedAt: "2026-12-01T06:00:00.000Z",
  },
  {
    _id: "674abc123456789012345002",
    name: "Sonar Bangla Express",
    number: "787",
    origin: "Dhaka",
    destination: "Chattogram",
    departureTime: "16:00",
    arrivalTime: "21:00",
    timezone: "Asia/Dhaka",
    fare: {
      amountMinor: 55000,
      currency: "BDT",
    },
    capacity: 100,
    confirmedCount: 62,
    createdAt: "2026-12-01T07:00:00.000Z",
    updatedAt: "2026-12-02T08:00:00.000Z",
  },
  {
    _id: "674abc123456789012345003",
    name: "Ekota Express",
    number: "705",
    origin: "Dhaka",
    destination: "Dinajpur",
    departureTime: "10:00",
    arrivalTime: "19:00",
    timezone: "Asia/Dhaka",
    fare: {
      amountMinor: 40000,
      currency: "BDT",
    },
    capacity: 100,
    confirmedCount: 48,
    createdAt: "2026-12-01T08:00:00.000Z",
    updatedAt: "2026-12-01T08:00:00.000Z",
  },
  {
    _id: "674abc123456789012345004",
    name: "Parabat Express",
    number: "709",
    origin: "Dhaka",
    destination: "Sylhet",
    departureTime: "06:30",
    arrivalTime: "13:00",
    timezone: "Asia/Dhaka",
    fare: {
      amountMinor: 32000,
      currency: "BDT",
    },
    capacity: 100,
    confirmedCount: 75,
    createdAt: "2026-12-02T06:00:00.000Z",
    updatedAt: "2026-12-02T09:00:00.000Z",
  },
  {
    _id: "674abc123456789012345005",
    name: "Chitra Express",
    number: "763",
    origin: "Dhaka",
    destination: "Khulna",
    departureTime: "19:00",
    arrivalTime: "03:00",
    timezone: "Asia/Dhaka",
    fare: {
      amountMinor: 45000,
      currency: "BDT",
    },
    capacity: 100,
    confirmedCount: 20,
    createdAt: "2026-12-02T10:00:00.000Z",
    updatedAt: "2026-12-02T10:00:00.000Z",
  },
];
