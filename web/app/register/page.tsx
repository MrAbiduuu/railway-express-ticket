import type { Metadata } from "next"

import { AuthShell } from "@/components/auth/auth-shell"
import { SignUpForm } from "@/components/auth/sign-up-form"

export const metadata: Metadata = {
  title: "Create account | Trackline",
  description: "Create a passenger account to book railway tickets.",
}

export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="Create account"
      title="Start your journey"
      description="Create a passenger account to book trains and keep every trip in one place."
    >
      <SignUpForm />
    </AuthShell>
  )
}
