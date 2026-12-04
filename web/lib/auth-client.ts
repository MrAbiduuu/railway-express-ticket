import { createAuthClient } from "better-auth/react"
import { inferAdditionalFields } from "better-auth/client/plugins"

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000",
  fetchOptions: {
    credentials: "include",
  },
  plugins: [
    inferAdditionalFields({
      user: {
        role: {
          type: ["PASSENGER", "OPERATOR", "ADMIN"],
          required: false,
          defaultValue: "PASSENGER",
          input: false,
        },
      },
    }),
  ],
})

export type AuthSession = typeof authClient.$Infer.Session
export type AuthUser = AuthSession["user"]
