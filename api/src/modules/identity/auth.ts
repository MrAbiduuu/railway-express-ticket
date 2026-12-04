import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";

import { client, db } from "../../config/db.ts";

const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:3000";
const isProduction = process.env.NODE_ENV === "production";

export const auth = betterAuth({
  appName: "Trackline",
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:5000",
  secret: process.env.BETTER_AUTH_SECRET,
  database: mongodbAdapter(db, { client }),
  trustedOrigins: [webOrigin],
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  user: {
    additionalFields: {
      role: {
        type: ["PASSENGER", "OPERATOR", "ADMIN"],
        required: false,
        defaultValue: "PASSENGER",
        input: false,
        returned: true,
      },
    },
  },
  advanced: {
    database: {
      joins: true,
    },
    defaultCookieAttributes: {
      // The web and API are separate deployments. Production cookies must be
      // sendable cross-site; locally the two ports are same-site.
      sameSite: isProduction ? "none" : "lax",
      secure: isProduction,
    },
  },
});

export type AuthSession = typeof auth.$Infer.Session;
