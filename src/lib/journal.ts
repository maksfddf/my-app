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
}

export const MOODS: MoodFace[] = [
  { id: 'excited', img: `${BASE}moods/excited.png` },
  { id: 'joyful', img: `${BASE}moods/joyful.png` },
  { id: 'grateful', img: `${BASE}moods/grateful.png` },
  { id: 'energized', img: `${BASE}moods/energized.png` },
  { id: 'sensitive', img: `${BASE}moods/sensitive.png` },
  { id: 'confused', img: `${BASE}moods/confused.png` },
  { id: 'bored', img: `${BASE}moods/bored.png` },
  { id: 'stressed', img: `${BASE}moods/stressed.png` },
  { id: 'angry', img: `${BASE}moods/angry.png` },
  { id: 'insecure', img: `${BASE}moods/insecure.png` },
  { id: 'hurt', img: `${BASE}moods/hurt.png` },
  { id: 'guilty', img: `${BASE}moods/guilty.png` },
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
