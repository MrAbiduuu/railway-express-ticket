"use client"

import { useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  CircleAlert,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
} from "lucide-react"

import { AuthField } from "@/components/auth/auth-field"
import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type FieldErrors = {
  email?: string
  password?: string
}

type SignInFormProps = {
  next?: string
}

function SignInForm({ next }: SignInFormProps) {
  const router = useRouter()
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const destination = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard"
  const registerHref = next ? `/register?next=${encodeURIComponent(next)}` : "/register"

  useEffect(() => {
    if (!isSessionPending && session?.user) {
      router.replace(destination)
    }
  }, [isSessionPending, session, router, destination])

  function clearError(field: keyof FieldErrors) {
    setErrors((current) =>
      current[field] ? { ...current, [field]: undefined } : current
    )
    setFormError("")
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError("")

    const nextErrors: FieldErrors = {}
    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      nextErrors.email = "Enter your email address."
    } else if (!emailPattern.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid email address."
    }

    if (!password) {
      nextErrors.password = "Enter your password."
    }

    setErrors(nextErrors)

    if (Object.values(nextErrors).some(Boolean)) {
      return
    }

    setIsSubmitting(true)

    try {
      const { error } = await authClient.signIn.email({
        email: trimmedEmail,
        password,
      })

      if (error) {
        setFormError(
          error.message ??
            "We couldn't sign you in. Check your details and try again."
        )
        return
      }

      router.replace(destination)
    } catch {
      setFormError(
        "Unable to reach the authentication service. Please try again."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div>
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <AuthField
          id="signin-email"
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          spellCheck={false}
          placeholder="you@example.com"
          value={email}
          error={errors.email}
          icon={<Mail className="size-4" strokeWidth={1.8} />}
          onChange={(event) => {
            setEmail(event.target.value)
            clearError("email")
          }}
        />

        <AuthField
          id="signin-password"
          label="Password"
          type={showPassword ? "text" : "password"}
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          error={errors.password}
          icon={<LockKeyhole className="size-4" strokeWidth={1.8} />}
          onChange={(event) => {
            setPassword(event.target.value)
            clearError("password")
          }}
          trailing={
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute top-1/2 right-1 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-[3px] text-track transition-colors hover:text-midnight focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none"
            >
              {showPassword ? (
                <EyeOff
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={1.8}
                />
              ) : (
                <Eye aria-hidden="true" className="size-4" strokeWidth={1.8} />
              )}
            </button>
          }
        />

        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[3px] border border-alert/25 bg-alert/5 px-3.5 py-3 text-[12.5px] leading-5 font-medium text-alert"
          >
            <CircleAlert
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
              strokeWidth={2}
            />
            <span>{formError}</span>
          </div>
        ) : null}

        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-12 w-full rounded-[3px] bg-signal text-[15px] font-bold text-midnight hover:bg-[#27b878]"
        >
          {isSubmitting ? (
            <>
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin"
                strokeWidth={2}
              />
              Signing in…
            </>
          ) : (
            "Sign in"
          )}
        </Button>
      </form>

      <p className="mt-7 text-center text-[13.5px] leading-6 text-track">
        New to Trackline?{" "}
        <Link
          href={registerHref}
          className="font-semibold text-signal-strong underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          Create a passenger account
        </Link>
      </p>
    </div>
  )
}

export { SignInForm }
