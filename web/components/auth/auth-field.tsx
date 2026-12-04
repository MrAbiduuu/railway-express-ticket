import type { ComponentProps, ReactNode } from "react"
import { CircleAlert } from "lucide-react"
import { cn } from "cn"

type AuthFieldProps = {
  id: string
  label: string
  icon: ReactNode
  error?: string
  hint?: string
  trailing?: ReactNode
} & Omit<ComponentProps<"input">, "id">

const inputClasses =
  "h-12 w-full rounded-[3px] border border-line bg-surface pl-11 pr-4 text-[15px] text-midnight shadow-[inset_0_1px_2px_rgba(20,43,59,0.04)] outline-none transition-colors placeholder:text-track/55 focus:border-signal focus:ring-2 focus:ring-signal/20 disabled:cursor-not-allowed disabled:bg-platform disabled:text-track aria-invalid:border-alert aria-invalid:focus:border-alert aria-invalid:focus:ring-alert/15"

function AuthField({
  id,
  label,
  icon,
  error,
  hint,
  trailing,
  className,
  ...inputProps
}: AuthFieldProps) {
  const descriptionId = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="block text-[13px] font-semibold text-midnight"
      >
        {label}
      </label>

      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-track"
        >
          {icon}
        </span>

        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={descriptionId}
          className={cn(inputClasses, trailing ? "pr-12" : "pr-4", className)}
          {...inputProps}
        />

        {trailing}
      </div>

      {error ? (
        <p
          id={`${id}-error`}
          className="flex items-start gap-1.5 text-[12.5px] leading-5 font-medium text-alert"
        >
          <CircleAlert
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0"
            strokeWidth={2}
          />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[12.5px] leading-5 text-track">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export { AuthField }
