export type PhraseCategory = 'need' | 'no' | 'feel' | 'body' | 'people' | 'overload'

export type CustomPhrase = {
  id: string
  text: string
  audio?: string
  category?: PhraseCategory
  pinned?: boolean
  createdAt: number
}

const KEY = 'tikho.phrases.v2'
const LEGACY_KEY = 'tikho.phrases.v1'

export const MAX_PHRASES = 60
export const MAX_AUDIO_BYTES = 1_200_000

function isPhrase(value: unknown): value is CustomPhrase {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    typeof item.text === 'string' &&
    typeof item.createdAt === 'number' &&
    (item.audio === undefined || typeof item.audio === 'string') &&
    (item.category === undefined || typeof item.category === 'string') &&
    (item.pinned === undefined || typeof item.pinned === 'boolean')
  )
}

export function newPhraseId(): string {
  return `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

export function loadPhrases(): CustomPhrase[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed.filter(isPhrase)
    }
    const legacy = localStorage.getItem(LEGACY_KEY)
    if (!legacy) return []
    const list: unknown = JSON.parse(legacy)
    if (!Array.isArray(list)) return []
    const migrated = list
      .filter((item): item is string => typeof item === 'string' && item.trim() !== '')
      .map((text, index) => ({
        id: `${newPhraseId()}${index}`,
        text,
        createdAt: Date.now(),
      }))
    savePhrases(migrated)
    return migrated
  } catch {
    return []
  }
}

export function savePhrases(list: CustomPhrase[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* storage blocked or full: the phrase stays for this session only */
  }
}

export function recordingSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getUserMedia === 'function' &&
    typeof window !== 'undefined' &&
    typeof window.MediaRecorder !== 'undefined'
  )
}

export type Recorder = {
  stop: () => Promise<string>
  cancel: () => void
}

export async function startRecording(): Promise<Recorder> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const chunks: Blob[] = []
  const recorder = new MediaRecorder(stream)
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data)
  }
  recorder.start()

  const release = () => {
    stream.getTracks().forEach((track) => track.stop())
  }

  return {
    stop: () =>
      new Promise<string>((resolve, reject) => {
        recorder.onstop = () => {
          release()
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })
          if (blob.size === 0) {
            reject(new Error('empty'))
            return
          }
          if (blob.size > MAX_AUDIO_BYTES) {
            reject(new Error('too-large'))
            return
          }
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result))
          reader.onerror = () => reject(new Error('read-failed'))
          reader.readAsDataURL(blob)
        }
        recorder.stop()
      }),
    cancel: () => {
      recorder.onstop = null
      if (recorder.state !== 'inactive') recorder.stop()
      release()
    },
  }
}

export function playAudio(src: string): void {
  const audio = new Audio(src)
  void audio.play().catch(() => {
    /* autoplay blocked: the person can tap again */
  })
}
