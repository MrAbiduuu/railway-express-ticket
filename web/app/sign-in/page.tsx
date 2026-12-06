import type { Metadata } from "next"

import { AuthShell } from "@/components/auth/auth-shell"
import { SignInForm } from "@/components/auth/sign-in-form"

export const metadata: Metadata = {
  title: "Sign in | Trackline",
  description: "Sign in to manage your railway bookings and travel history.",
}

type SignInPageProps = {
  searchParams: Promise<{
    next?: string | string[]
  }>
}

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function safeNextPath(value: string | undefined) {
  if (!value || !value.startsWith("/")) return undefined
  if (value.startsWith("//")) return undefined
  return value
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams
  const next = safeNextPath(firstParam(params.next))

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in to your account"
      description="Pick up where you left off — review bookings or book your next journey."
    >
      <SignInForm next={next} />
    </AuthShell>
  )
}
