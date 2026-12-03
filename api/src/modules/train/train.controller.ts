import type { Request, Response } from "express";
import trainService from "./train.service.ts";

export const getAllTrains = async (req: Request, res: Response) => {
  const trains = await trainService.loadAllTrains();
  res.send({
    data: trains,
  });
};

export default { getAllTrains };
