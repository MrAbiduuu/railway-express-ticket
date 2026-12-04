"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import {
  CircleAlert,
  ImageIcon,
  LoaderCircle,
  Mail,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react"

import { AuthField } from "@/components/auth/auth-field"
import { UserAvatar } from "@/components/user-avatar"
import { authClient, type AuthUser } from "@/lib/auth-client"

type ProfileEditDialogProps = {
  user: AuthUser
  onDismiss: () => void
  onSaved: () => void
}

type FieldErrors = {
  name?: string
  image?: string
}

const roleLabels: Record<string, string> = {
  PASSENGER: "Passenger",
  OPERATOR: "Operator",
  ADMIN: "Admin",
}

function validateImageUrl(value: string) {
  if (!value) {
    return undefined
  }

  try {
    const url = new URL(value)

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "Use an http:// or https:// image link."
    }
  } catch {
    return "Enter a valid image URL."
  }

  return undefined
}

function ProfileEditDialog({
  user,
  onDismiss,
  onSaved,
}: ProfileEditDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [name, setName] = useState(user.name)
  const [imageUrl, setImageUrl] = useState(user.image ?? "")
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    if (!dialog.open) {
      dialog.showModal()
    }

    return () => {
      if (dialog.open) {
        dialog.close()
      }
    }
  }, [])

  const role = user.role ? (roleLabels[user.role] ?? "Passenger") : "Passenger"

  function requestClose() {
    if (!isSaving) {
      onDismiss()
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError("")

    const trimmedName = name.trim()
    const trimmedImage = imageUrl.trim()
    const nextErrors: FieldErrors = {}

    if (!trimmedName) {
      nextErrors.name = "Enter your full name."
    }

    const imageError = validateImageUrl(trimmedImage)

    if (imageError) {
      nextErrors.image = imageError
    }

    setErrors(nextErrors)

    if (Object.values(nextErrors).some(Boolean)) {
      return
    }

    setIsSaving(true)

    try {
      const { error } = await authClient.updateUser({
        name: trimmedName,
        image: trimmedImage || null,
      })

      if (error) {
        setFormError(
          error.message ?? "We couldn't save your changes. Please try again."
        )
        return
      }

      onDismiss()
      onSaved()
    } catch {
      setFormError(
        "Unable to reach the authentication service. Please try again."
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="edit-profile-title"
      onCancel={(event) => {
        event.preventDefault()
        requestClose()
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          requestClose()
        }
      }}
      className="m-auto max-h-[calc(100svh-2rem)] w-[min(94vw,32rem)] overflow-y-auto rounded-[8px] border border-line bg-surface p-0 text-midnight shadow-[0_40px_120px_-30px_rgba(10,24,34,0.7)] [&::backdrop]:bg-midnight/70 [&::backdrop]:backdrop-blur-[2px]"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-5 sm:px-6">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-signal-strong uppercase">
              Account settings
            </p>
            <h2
              id="edit-profile-title"
              className="mt-1.5 font-heading text-xl font-extrabold tracking-[-0.03em] text-midnight"
            >
              Edit profile
            </h2>
            <p className="mt-1.5 text-[13px] leading-6 text-track">
              Update how your name and photo appear across Trackline.
            </p>
          </div>

          <button
            type="button"
            onClick={requestClose}
            disabled={isSaving}
            aria-label="Close edit profile"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-[3px] text-track transition-colors hover:bg-platform hover:text-midnight focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none disabled:opacity-50"
          >
            <X aria-hidden="true" className="size-4" strokeWidth={2} />
          </button>
        </div>

        <div className="space-y-5 px-5 py-5 sm:px-6">
          <div className="flex items-center gap-3 rounded-[3px] border border-line bg-platform px-4 py-3">
            <UserAvatar
              user={{ name, image: imageUrl.trim() || null }}
              size={48}
              className="[&]:border-line [&]:bg-surface"
            />
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-midnight">
                Profile photo
              </p>
              <p className="text-[12px] leading-5 text-track">
                Paste a direct image link below, or leave it blank to use the
                default avatar.
              </p>
            </div>
          </div>

          <AuthField
            id="edit-name"
            label="Full name"
            type="text"
            name="name"
            autoComplete="name"
            placeholder="Your full name"
            value={name}
            maxLength={80}
            error={errors.name}
            icon={<UserRound className="size-4" strokeWidth={1.8} />}
            onChange={(event) => {
              setName(event.target.value)
              setErrors((current) =>
                current.name ? { ...current, name: undefined } : current
              )
              setFormError("")
            }}
          />

          <AuthField
            id="edit-image"
            label="Profile image URL"
            type="url"
            name="image"
            inputMode="url"
            autoComplete="url"
            spellCheck={false}
            placeholder="https://example.com/photo.jpg"
            value={imageUrl}
            error={errors.image}
            hint="Optional. Use a public https:// link to an image."
            icon={<ImageIcon className="size-4" strokeWidth={1.8} />}
            onChange={(event) => {
              setImageUrl(event.target.value)
              setErrors((current) =>
                current.image ? { ...current, image: undefined } : current
              )
              setFormError("")
            }}
          />

          <AuthField
            id="edit-email"
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            value={user.email}
            readOnly
            hint="Email changes aren't available yet."
            icon={<Mail className="size-4" strokeWidth={1.8} />}
          />

          <div className="flex items-start gap-2.5 rounded-[3px] border border-line bg-platform px-3.5 py-3 text-[12.5px] leading-5 text-track">
            <ShieldCheck
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-signal-strong"
              strokeWidth={2}
            />
            <span>
              Your role is{" "}
              <span className="font-semibold text-midnight">{role}</span>. Role
              changes are handled by an administrator.
            </span>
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
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-line px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={requestClose}
            disabled={isSaving}
            className="inline-flex h-10 items-center justify-center rounded-[3px] border border-line bg-surface px-4 text-[13px] font-semibold text-midnight transition-colors hover:border-track/40 hover:bg-platform focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-[3px] bg-signal px-4 text-[13px] font-bold text-midnight transition-colors hover:bg-[#27b878] focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                  strokeWidth={2}
                />
                Saving…
              </>
            ) : (
              "Save changes"
            )}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export { ProfileEditDialog }
