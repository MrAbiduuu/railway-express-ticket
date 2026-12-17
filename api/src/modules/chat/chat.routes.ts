import { GoogleGenAI } from "@google/genai";
import { Router } from "express";
import { getGeminiKey } from "../../config/env.ts";
import { resolve } from "node:dns";

export const chatRouter = Router();

const env = getGeminiKey();

const ai = new GoogleGenAI({ apiKey: env.gemini_api_key });

chatRouter.get("/general", async (req, res) => {
  const interations = await ai.interactions.create({
    model: env.gemini_model,
    input: "how earth rotates",
  });
  console.log(interations.output_text);
  res.send({
    messange: interations.output_text,
  });
});
chatRouter.get("/stream", async (req, res) => {
  res.setHeader("Content-Type", "text/plain");

  const stream = await ai.interactions.create({
    model: env.gemini_model,
    input: "Explain in one line : Potato Fries Good For Health",
    stream: true,
  });

  for await (const event of stream) {
    console.log(event);
  }
  console.log("Streaming Complete");
  res.end();
});
