'use client'

import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Category } from '@/lib/types'

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
}) {
  return (
    <header className="flex items-start justify-between gap-3 px-5 pb-4 pt-[calc(1.75rem+env(safe-area-inset-top))]">
      <div className="min-w-0">
        <h1 className="font-display text-[36px] font-semibold leading-[1.05] tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[15px] text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  )
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-raised px-2.5 py-1 text-[12px] font-medium text-muted',
        className
      )}
    >
      {children}
    </span>
  )
}

const tone: Record<Category, string> = {
  Kuliner: 'bg-terra/20 text-[#EE9C78]',
  Perjalanan: 'bg-[#2A3A33] text-[#9ED0B2]',
  'Ide kencan': 'bg-primary/15 text-[#F28B7B]',
  Hiburan: 'bg-[#3B3322] text-[#E8C46F]',
  Lainnya: 'bg-raised text-muted',
}

export function CategoryBadge({ category }: { category: Category }) {
  return <Badge className={tone[category]}>{category}</Badge>
}

export function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={cn('chip', active && 'chip-on')}>
      {children}
    </button>
  )
}

export function Spinner() {
  return (
    <div className="flex justify-center py-16 text-muted" role="status" aria-label="Memuat">
      <Loader2 className="animate-spin" />
    </div>
  )
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="mx-5 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-[#F5A397]" role="alert">
      {message}
    </div>
  )
}

export function Empty({
  icon,
  title,
  text,
  action,
}: {
  icon: ReactNode
  title: string
  text: string
  action?: ReactNode
}) {
  return (
    <div className="mx-5 flex flex-col items-center rounded-2xl border border-dashed border-line px-6 py-12 text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-cocoa text-terra">{icon}</div>
      <h3 className="font-display text-xl font-semibold">{title}</h3>
      <p className="mt-1.5 max-w-xs text-sm text-muted">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-cream/90">
        {label}
        {hint && <span className="ml-1.5 font-normal text-muted">{hint}</span>}
      </span>
      {children}
    </label>
  )
}

export function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <span className="mb-1.5 block text-sm font-medium text-cream/90">{label}</span>
      {children}
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  disabled,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  disabled?: boolean
}) {
  return (
    <div
      role="radiogroup"
      className={cn('grid gap-1 rounded-xl border border-line bg-bg p-1', disabled && 'opacity-50')}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          disabled={disabled}
          onClick={() => onChange(o.value)}
          className={cn(
            'rounded-lg px-3 py-2 text-sm font-medium transition',
            value === o.value ? 'bg-primary text-white' : 'text-muted hover:text-cream'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
