import type { CSSProperties, ReactNode } from 'react'

export function Slider({
  value,
  onChange,
  label,
  compact,
}: {
  value: number
  onChange: (value: number) => void
  label: string
  compact?: boolean
}) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <input
      className={compact ? 'slider slider-compact' : 'slider'}
      type="range"
      min={0}
      max={100}
      step={1}
      value={pct}
      aria-label={label}
      onChange={(event) => onChange(Number(event.target.value) / 100)}
      style={{ '--fill': `${pct}%` } as CSSProperties}
    />
  )
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`toggle ${checked ? 'is-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle-knob" />
    </button>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>
}
