type IconProps = { className?: string }

const base = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

export const ListenIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" />
  </svg>
)

export const BreatheIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="12" cy="12" r="0.6" fill="currentColor" />
  </svg>
)

export const GroundIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M4 8h16M7 12h10M10 16h4" />
    <path d="M12 20v0" />
  </svg>
)

export const SettingsIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M4 7h16M4 12h16M4 17h16" />
    <circle cx="9" cy="7" r="2" fill="currentColor" stroke="none" />
    <circle cx="15" cy="12" r="2" fill="currentColor" stroke="none" />
    <circle cx="8" cy="17" r="2" fill="currentColor" stroke="none" />
  </svg>
)

export const ChatIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7A2.5 2.5 0 0 1 17.5 16H9l-5 4z" />
    <path d="M8 8.5h8M8 11.5h5" />
  </svg>
)

export const JournalIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M8 9h8M8 13h8M8 17h5" />
  </svg>
)

export const CloseIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

export const RainDropIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M12 4c3.2 4.2 5 6.7 5 9.2a5 5 0 0 1-10 0C7 10.7 8.8 8.2 12 4z" />
  </svg>
)

export const WavesIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M3 14c1.8-1.6 3.4-1.6 5.2 0s3.4 1.6 5.2 0 3.4-1.6 5.2 0" />
    <path d="M3 18.5c1.8-1.6 3.4-1.6 5.2 0s3.4 1.6 5.2 0 3.4-1.6 5.2 0" />
  </svg>
)

export const LayersIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M12 4l8 4-8 4-8-4z" />
    <path d="M4 12l8 4 8-4M4 16l8 4 8-4" />
  </svg>
)

export const SparkleIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M12 4l1.7 4.6L18 10l-4.3 1.4L12 16l-1.7-4.6L6 10l4.3-1.4z" />
  </svg>
)

export const FanIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <circle cx="12" cy="12" r="2.2" />
    <path d="M12 9.8c-.8-2.6 0-5.8 2.6-5.8 1.9 0 3 1.9 2.1 3.9" />
    <path d="M14.2 12c2.6-.8 5.8 0 5.8 2.6 0 1.9-1.9 3-3.9 2.1" />
    <path d="M12 14.2c.8 2.6 0 5.8-2.6 5.8-1.9 0-3-1.9-2.1-3.9" />
    <path d="M9.8 12c-2.6.8-5.8 0-5.8-2.6 0-1.9 1.9-3 3.9-2.1" />
  </svg>
)

export const MoodIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8.4 14.2c.9 1.4 2.2 2.1 3.6 2.1s2.7-.7 3.6-2.1" />
    <path d="M9 9.4h.01M15 9.4h.01" />
  </svg>
)

export const BreezeIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M3 8h9.5a2.8 2.8 0 1 0-2.8-2.8" />
    <path d="M3 12.5h13.5a2.8 2.8 0 1 1-2.8 2.8" />
    <path d="M3 17h6.5" />
  </svg>
)

export const GuideIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M6 4.5h9.5A2.5 2.5 0 0 1 18 7v12.5H8.5A2.5 2.5 0 0 1 6 17V4.5Z" />
    <path d="M9.2 8.6h5.6M9.2 12h5.6M9.2 15.4h3.4" />
  </svg>
)

export const CalmIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M20.2 13.4A8.2 8.2 0 0 1 10.6 3.8a8.4 8.4 0 1 0 9.6 9.6Z" />
  </svg>
)
