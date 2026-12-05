"use client"

import {
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from "react"
import {
  CircleAlert,
  ImageIcon,
  LoaderCircle,
  Mail,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react"
import { cn } from "cn"

import { UserAvatar } from "@/components/user-avatar"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { authClient, type AuthUser } from "@/lib/auth-client"
import { displayRole, roleLabels } from "@/lib/roles"

type ProfileEditDialogProps = {
  user: AuthUser
  onDismiss: () => void
  onSaved: () => void
}

type FieldErrors = {
  name?: string
  image?: string
}

type ProfileFieldProps = {
  id: string
  label: string
  icon: ReactNode
  error?: string
  hint?: string
} & ComponentProps<typeof Input>

function ProfileField({
  id,
  label,
  icon,
  error,
  hint,
  className,
  ...props
}: ProfileFieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-[13px] font-semibold text-foreground">
        {label}
      </Label>
      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
        >
          {icon}
        </span>
        <Input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn("h-11 pl-10 text-[15px]", className)}
          {...props}
        />
      </div>
      {error ? (
        <p
          id={`${id}-error`}
          className="flex items-start gap-1.5 text-[12.5px] leading-5 font-medium text-destructive"
        >
          <CircleAlert
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0"
            strokeWidth={2}
          />
          {error}
        </p>
      ) : hint ? (
        <p
          id={`${id}-hint`}
          className="text-[12.5px] leading-5 text-muted-foreground"
        >
          {hint}
        </p>
      ) : null}
    </div>
  )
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
  const [name, setName] = useState(user.name)
  const [imageUrl, setImageUrl] = useState(user.image ?? "")
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  const role = roleLabels[displayRole(user.role)]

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
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          requestClose()
        }
      }}
    >
      <DialogContent showCloseButton={false} className="gap-0 p-0 sm:max-w-lg">
        <DialogHeader className="flex-row items-start justify-between gap-4 border-b border-border px-5 py-5 text-left sm:px-6">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-signal-strong uppercase">
              Account settings
            </p>
            <DialogTitle className="mt-1.5 font-heading text-xl font-extrabold tracking-[-0.03em]">
              Edit profile
            </DialogTitle>
            <DialogDescription className="mt-1.5 text-[13px] leading-6">
              Update how your name and photo appear across Trackline.
            </DialogDescription>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={requestClose}
            disabled={isSaving}
            aria-label="Close edit profile"
            className="shrink-0"
          >
            <X aria-hidden="true" strokeWidth={2} />
          </Button>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate>
          <div className="space-y-5 px-5 py-5 sm:px-6">
            <Card
              size="sm"
              className="flex-row items-center gap-3 bg-muted/50 px-4"
            >
              <UserAvatar
                user={{ name, image: imageUrl.trim() || null }}
                size={48}
                className="border-border bg-card"
              />
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-foreground">
                  Profile photo
                </p>
                <p className="text-xs leading-5 text-muted-foreground">
                  Paste a direct image link below, or leave it blank to use the
                  default avatar.
                </p>
              </div>
            </Card>

            <ProfileField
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

            <ProfileField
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

            <ProfileField
              id="edit-email"
              label="Email address"
              type="email"
              name="email"
              autoComplete="email"
              value={user.email}
              readOnly
              hint="Email changes aren't available yet."
              icon={<Mail className="size-4" strokeWidth={1.8} />}
              className="read-only:bg-muted/60"
            />

            <Alert className="border-border bg-muted/50">
              <ShieldCheck
                aria-hidden="true"
                className="text-signal-strong"
                strokeWidth={2}
              />
              <AlertDescription className="text-[12.5px] leading-5">
                Your role is{" "}
                <span className="font-semibold text-foreground">{role}</span>.
                Role changes are handled by an administrator.
              </AlertDescription>
            </Alert>

            {formError ? (
              <Alert variant="destructive">
                <CircleAlert aria-hidden="true" strokeWidth={2} />
                <AlertDescription className="font-medium">
                  {formError}
                </AlertDescription>
              </Alert>
            ) : null}
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-border px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={requestClose}
              disabled={isSaving}
              className="h-10 px-4 text-[13px] font-semibold"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              size="lg"
              disabled={isSaving}
              className="h-10 gap-2 bg-signal px-4 text-[13px] font-bold text-midnight hover:bg-signal/90"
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
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export { ProfileEditDialog }
