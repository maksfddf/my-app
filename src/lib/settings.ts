import { useCallback, useEffect, useState } from 'react'
import type { SoundId } from './audio'
import type { Lang } from './i18n'

export type ThemeId = 'night' | 'day' | 'mist' | 'peat' | 'mono' | 'quiet'

export interface Settings {
  theme: ThemeId
  dim: number
  fontScale: number
  reduceMotion: boolean
  ambient: boolean
  haptics: boolean
  master: number
  volumes: Record<SoundId, number>
  mySound: SoundId | null
  pinned: string[]
  sosName: string
  sosPhone: string
  speechRate: number
  pattern: string
  lang: Lang
}

const KEY = 'tikho.settings.v1'
const THEME_KEY = 'tikho.theme.v2'

const prefersReducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const prefersMoreContrast =
  typeof window !== 'undefined' && window.matchMedia('(prefers-contrast: more)').matches

export const DEFAULTS: Settings = {
  theme: prefersMoreContrast ? 'day' : 'night',
  dim: 0.05,
  fontScale: 1,
  reduceMotion: prefersReducedMotion,
  ambient: !prefersMoreContrast,
  haptics: false,
  master: 0.8,
  volumes: { rain: 0, ocean: 0, brown: 0, pink: 0, hum: 0, wind: 0 },
  mySound: null,
  pinned: [],
  sosName: '',
  sosPhone: '',
  speechRate: 0.95,
  pattern: 'box',
  lang: 'ru',
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...DEFAULTS }
    const parsed = JSON.parse(raw) as Partial<Settings>
    const themeLocked = localStorage.getItem(THEME_KEY) !== null
    if (!themeLocked) localStorage.setItem(THEME_KEY, 'night')
    return {
      ...DEFAULTS,
      ...parsed,
      theme: themeLocked ? (parsed.theme ?? DEFAULTS.theme) : DEFAULTS.theme,
      volumes: { ...DEFAULTS.volumes, ...(parsed.volumes ?? {}) },
    }
  } catch {
    return { ...DEFAULTS }
  }
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(loadSettings)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings))
    } catch {
      /* storage full or blocked */
    }
  }, [settings])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = settings.theme
    root.dataset.motion = settings.reduceMotion ? 'reduced' : 'full'
    root.lang = settings.lang
    root.style.setProperty('--font-scale', String(settings.fontScale))
    root.style.setProperty('--dim', String(settings.dim))
  }, [settings.theme, settings.reduceMotion, settings.fontScale, settings.dim, settings.lang])

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }, [])

  return [settings, update] as const
}
