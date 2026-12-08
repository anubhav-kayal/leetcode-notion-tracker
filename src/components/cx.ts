/** Joins class names, skipping falsy values. */
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}

/** Shared text input / select styling. */
export const inputClass =
  'rounded-control border border-rule-strong bg-card px-3 py-1.5 text-body text-ink placeholder:text-pencil outline-none focus:border-pen'
