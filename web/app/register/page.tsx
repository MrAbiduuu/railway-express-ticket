import type { Metadata } from "next"

import { AuthShell } from "@/components/auth/auth-shell"
import { SignUpForm } from "@/components/auth/sign-up-form"

export const metadata: Metadata = {
  title: "Create account | Trackline",
  description: "Create a passenger account to book railway tickets.",
}

type RegisterPageProps = {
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

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const params = await searchParams
  const next = safeNextPath(firstParam(params.next))

  return (
    <AuthShell
      eyebrow="Create account"
      title="Start your journey"
      description="Create a passenger account to book trains and keep every trip in one place."
    >
      <SignUpForm next={next} />
    </AuthShell>
  )
}
