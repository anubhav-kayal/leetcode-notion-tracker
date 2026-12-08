import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { Difficulty, SubmissionResult } from '../lib/types'
import { cx } from './cx'

/** Shared building blocks for the notebook design system. */

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div className="min-w-0">
        <h1 className="text-display font-semibold text-ink">{title}</h1>
        {description && <p className="text-body text-graphite mt-1 max-w-prose">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  )
}

export function Panel({ title, action, children, className, padded = true }: {
  title?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
  padded?: boolean
}) {
  return (
    <section className={cx('bg-card border border-rule rounded-panel', className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
          {title && <h2 className="text-body font-semibold text-ink">{title}</h2>}
          {action}
        </div>
      )}
      <div className={cx(padded && 'px-5 pb-5', padded && !title && !action && 'pt-5')}>{children}</div>
    </section>
  )
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-pen text-white hover:bg-pen/90 border border-transparent dark:text-paper',
  secondary: 'bg-card text-ink border border-rule-strong hover:bg-well',
  ghost: 'text-graphite hover:text-ink hover:bg-well border border-transparent',
  danger: 'text-bad border border-bad/30 hover:bg-bad/10',
}

export function Button({ variant = 'secondary', size = 'md', className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: 'sm' | 'md'
}) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-control font-medium transition-colors cursor-pointer',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        size === 'sm' ? 'text-caption px-2.5 py-1' : 'text-body px-3.5 py-1.5',
        BUTTON_VARIANTS[variant],
        className
      )}
    />
  )
}

const DIFFICULTY_CLASS: Record<Difficulty, string> = {
  Easy: 'text-easy',
  Medium: 'text-medium',
  Hard: 'text-hard',
}

/** Difficulty as colored text, matching LeetCode's own convention. */
export function DifficultyLabel({ difficulty }: { difficulty: Difficulty }) {
  return <span className={cx('text-caption font-medium', DIFFICULTY_CLASS[difficulty])}>{difficulty}</span>
}

export function VerdictMark({ result }: { result: SubmissionResult }) {
  const ok = result === 'Accepted'
  return (
    <span
      title={result}
      aria-label={result}
      className={cx('inline-block w-2 h-2 rounded-full shrink-0', ok ? 'bg-ok' : 'bg-bad')}
    />
  )
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="graph-paper rounded-panel border border-dashed border-rule-strong px-6 py-10 text-center">
      <h3 className="text-lead font-semibold text-ink">{title}</h3>
      {children && <p className="text-body text-graphite mt-1 max-w-sm mx-auto">{children}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx('animate-pulse rounded-control bg-well', className)} />
}

/** A thin progress bar; `value` is 0–100. */
export function Meter({ value, tone = 'pen', label }: { value: number; tone?: 'pen' | 'ok' | 'warn' | 'bad'; label: string }) {
  const color = { pen: 'bg-pen', ok: 'bg-ok', warn: 'bg-warn', bad: 'bg-bad' }[tone]
  return (
    <div role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="h-1.5 rounded-full bg-well overflow-hidden">
      <div className={cx('h-full rounded-full', color)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}

/** A small segmented control for mutually exclusive filters. */
export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T
  options: ReadonlyArray<{ value: T; label: string }>
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-control border border-rule-strong bg-card p-0.5">
      {options.map(o => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'px-3 py-1 text-caption rounded-[4px] cursor-pointer transition-colors',
            value === o.value ? 'bg-ink text-paper font-medium' : 'text-graphite hover:text-ink'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

