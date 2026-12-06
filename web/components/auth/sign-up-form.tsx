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
  ShieldCheck,
  UserRound,
} from "lucide-react"

import { AuthField } from "@/components/auth/auth-field"
import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type FieldErrors = {
  name?: string
  email?: string
  password?: string
  confirmPassword?: string
}

type SignUpFormProps = {
  next?: string
}

function SignUpForm({ next }: SignUpFormProps) {
  const router = useRouter()
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const destination = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard"
  const signInHref = next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in"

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
    const trimmedName = name.trim()
    const trimmedEmail = email.trim()

    if (!trimmedName) {
      nextErrors.name = "Enter your full name."
    }

    if (!trimmedEmail) {
      nextErrors.email = "Enter your email address."
    } else if (!emailPattern.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid email address."
    }

    if (!password) {
      nextErrors.password = "Create a password."
    } else if (password.length < 8) {
      nextErrors.password = "Use at least 8 characters."
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = "Re-enter your password."
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Passwords do not match."
    }

    setErrors(nextErrors)

    if (Object.values(nextErrors).some(Boolean)) {
      return
    }

    setIsSubmitting(true)

    try {
      const { error } = await authClient.signUp.email({
        name: trimmedName,
        email: trimmedEmail,
        password,
      })

      if (error) {
        setFormError(
          error.message ??
            "We couldn't create your account. Check your details and try again."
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
          id="signup-name"
          label="Full name"
          type="text"
          name="name"
          autoComplete="name"
          placeholder="Your full name"
          value={name}
          error={errors.name}
          icon={<UserRound className="size-4" strokeWidth={1.8} />}
          onChange={(event) => {
            setName(event.target.value)
            clearError("name")
          }}
        />

        <AuthField
          id="signup-email"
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
          id="signup-password"
          label="Password"
          type={showPassword ? "text" : "password"}
          name="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={password}
          error={errors.password}
          hint="Use at least 8 characters."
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

        <AuthField
          id="signup-confirm-password"
          label="Confirm password"
          type={showPassword ? "text" : "password"}
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={confirmPassword}
          error={errors.confirmPassword}
          icon={<LockKeyhole className="size-4" strokeWidth={1.8} />}
          onChange={(event) => {
            setConfirmPassword(event.target.value)
            clearError("confirmPassword")
          }}
        />

        <div className="flex items-start gap-3 rounded-[3px] border border-line bg-surface px-4 py-3">
          <ShieldCheck
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-signal-strong"
            strokeWidth={1.9}
          />
          <p className="text-[12.5px] leading-5 text-track">
            All new accounts start as passengers. An admin can grant operator or
            admin access later.
          </p>
        </div>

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
              Creating account…
            </>
          ) : (
            "Create account"
          )}
        </Button>
      </form>

      <p className="mt-7 text-center text-[13.5px] leading-6 text-track">
        Already have an account?{" "}
        <Link
          href={signInHref}
          className="font-semibold text-signal-strong underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          Sign in
        </Link>
      </p>
    </div>
  )
}

export { SignUpForm }
