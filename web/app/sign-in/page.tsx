import type { Metadata } from "next"

import { AuthShell } from "@/components/auth/auth-shell"
import { SignInForm } from "@/components/auth/sign-in-form"

export const metadata: Metadata = {
  title: "Sign in | Trackline",
  description: "Sign in to manage your railway bookings and travel history.",
}

export default function SignInPage() {
  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in to your account"
      description="Pick up where you left off — review bookings or book your next journey."
    >
      <SignInForm />
    </AuthShell>
  )
}
