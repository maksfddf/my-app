const BASE = import.meta.env.BASE_URL

export type MoodId =
  | 'excited'
  | 'joyful'
  | 'grateful'
  | 'energized'
  | 'sensitive'
  | 'confused'
  | 'bored'
  | 'stressed'
  | 'angry'
  | 'insecure'
  | 'hurt'
  | 'guilty'

export interface MoodFace {
  id: MoodId
  img: string
  tint: string
}

export const MOODS: MoodFace[] = [
  { id: 'excited', tint: '#f6a8c0', img: `${BASE}moods/excited.png?v=2` },
  { id: 'joyful', tint: '#ff9ab8', img: `${BASE}moods/joyful.png?v=2` },
  { id: 'grateful', tint: '#c0a6ee', img: `${BASE}moods/grateful.png?v=2` },
  { id: 'energized', tint: '#9cd8ef', img: `${BASE}moods/energized.png?v=2` },
  { id: 'sensitive', tint: '#a9d4ee', img: `${BASE}moods/sensitive.png?v=2` },
  { id: 'confused', tint: '#9fb8ee', img: `${BASE}moods/confused.png?v=2` },
  { id: 'bored', tint: '#b6d3ad', img: `${BASE}moods/bored.png?v=2` },
  { id: 'stressed', tint: '#8ed0b1', img: `${BASE}moods/stressed.png?v=2` },
  { id: 'angry', tint: '#f3ab7b', img: `${BASE}moods/angry.png?v=2` },
  { id: 'insecure', tint: '#f4c984', img: `${BASE}moods/insecure.png?v=2` },
  { id: 'hurt', tint: '#f6c866', img: `${BASE}moods/hurt.png?v=2` },
  { id: 'guilty', tint: '#f0dc84', img: `${BASE}moods/guilty.png?v=2` },
]

export interface JournalEntry {
  id: string
  ts: number
  helps: string[]
  mood?: MoodId
}

export const HELP_KEYS = ['noise', 'breathing', 'ground', 'left', 'water', 'dark', 'pause']

const KEY = 'tikho.journal.v1'

export function loadEntries(): JournalEntry[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const list = JSON.parse(raw) as JournalEntry[]
    return Array.isArray(list) ? list.slice(0, 200) : []
  } catch {
    return []
  }
}

export function saveEntries(entries: JournalEntry[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries.slice(0, 200)))
  } catch {
    /* storage blocked */
  }
}

export function newEntry(mood?: MoodId): JournalEntry {
  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : String(Date.now())
  return { id, ts: Date.now(), helps: [], mood }
}

export function formatStamp(ts: number, lang: 'ru' | 'en'): string {
  const date = new Date(ts)
  const today = new Date()
  const locale = lang === 'ru' ? 'ru-RU' : 'en-GB'
  const sameDay =
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  const time = date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  if (sameDay) return `${lang === 'ru' ? 'сегодня' : 'today'}, ${time}`
  return `${date.toLocaleDateString(locale, { day: 'numeric', month: 'long' })}, ${time}`
}
