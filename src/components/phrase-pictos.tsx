type Props = { name: string; className?: string }

const base = {
  viewBox: '0 0 40 40',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.9,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

export function PhrasePicto({ name, className }: Props) {
  const common = { ...base, className }
  switch (name) {
    case 'pause':
      return (
        <svg {...common}>
          <path d="M13 11v18M27 11v18" strokeWidth="3.4" />
          <path d="M6 20h28" opacity="0.35" />
        </svg>
      )
    case 'notNow':
      return (
        <svg {...common}>
          <circle cx="20" cy="21" r="11" />
          <path d="M20 15v6l4 3" />
          <path d="M20 6v2" opacity="0.5" />
        </svg>
      )
    case 'loud':
      return (
        <svg {...common}>
          <path d="M8 17h5l6-5v16l-6-5H8z" />
          <path d="M24 15c2 1.6 3 3.4 3 5s-1 3.4-3 5" />
          <path d="M28 11c3 2.6 4.5 5.6 4.5 9s-1.5 6.4-4.5 9" opacity="0.6" />
        </svg>
      )
    case 'noTalk':
      return (
        <svg {...common}>
          <path d="M9 14h22v11a3 3 0 0 1-3 3H15l-6 4z" />
          <path d="M15 19h10" opacity="0.55" />
          <path d="M25 9L15 31" opacity="0.8" />
        </svg>
      )
    case 'leave':
      return (
        <svg {...common}>
          <path d="M15 8H9v24h6" />
          <path d="M22 13l7 7-7 7" />
          <path d="M29 20H16" />
        </svg>
      )
    case 'help':
      return (
        <svg {...common}>
          <path d="M14 26V15a3 3 0 0 1 6 0v-3a3 3 0 0 1 6 0v12" />
          <path d="M14 24l-2.5-3a2.6 2.6 0 0 1 4-3.2" />
          <path d="M26 24c0 4-3 8-8 8s-8-4-8-8" opacity="0.55" />
        </svg>
      )
    case 'okay':
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="12" />
          <path d="M14 20.5l4 4 8-8.5" strokeWidth="2.6" />
        </svg>
      )
    case 'bright':
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="6" />
          <path d="M20 6v3M20 31v3M6 20h3M31 20h3M10 10l2 2M28 28l2 2M30 10l-2 2M12 28l-2 2" />
        </svg>
      )
    case 'quietPlace':
      return (
        <svg {...common}>
          <path d="M7 19l13-10 13 10" />
          <path d="M10 19v12h20V19" />
          <path d="M16 31v-7h8v7" opacity="0.55" />
        </svg>
      )
    case 'overload':
      return (
        <svg {...common}>
          <path d="M20 20a3 3 0 1 1 3 3c-4 0-6 4-6 8" />
          <path d="M9 12c3-4 7-6 11-6" opacity="0.5" />
          <path d="M31 28c-3 4-7 6-11 6" opacity="0.5" />
        </svg>
      )
    case 'noTouch':
      return (
        <svg {...common}>
          <path d="M16 28V13a2.6 2.6 0 0 1 5 0v9" />
          <path d="M21 22v-1.5a2.6 2.6 0 0 1 5 0V24" />
          <path d="M16 24l-2.5-2.6a2.4 2.4 0 0 1 3.4-3.4" />
          <path d="M26 24c0 5-3.4 9-9 9s-9-4-9-9" opacity="0.55" />
        </svg>
      )
    default:
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="11" />
          <path d="M20 18v8M20 14h.01" />
        </svg>
      )
  }
}
