import { Router } from "express";
import trainController from "./train.controller.ts";

export const trainRouter = Router();

// Public catalog.
trainRouter.get("/", trainController.getAllTrains);
trainRouter.get("/:trainId", trainController.getTrainById);

// Operators and admins create trains; only admins edit any train.
trainRouter.post("/", trainController.createTrain);
trainRouter.patch("/:trainId", trainController.updateTrain);

// mount the router on an app
