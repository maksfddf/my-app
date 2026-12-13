import { useState, type CSSProperties } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { MOODS, newEntry, loadEntries, saveEntries, type MoodId } from '../lib/journal'
import { useT, tr } from '../lib/i18n'
import { CloseIcon } from '../components/icons'

type NextView = 'listen' | 'breathe' | 'ground'

const CALMER: MoodId[] = ['excited', 'joyful', 'grateful', 'energized']
const HEAVY: MoodId[] = ['sensitive', 'confused', 'stressed', 'angry', 'insecure', 'hurt', 'guilty']

function nextFor(mood: MoodId | null): { view: NextView; key: string } {
  if (mood && CALMER.includes(mood)) return { view: 'listen', key: 'checkin.nextCalm' }
  if (mood && HEAVY.includes(mood)) return { view: 'breathe', key: 'checkin.nextBreathe' }
  if (mood === 'bored') return { view: 'ground', key: 'checkin.nextGround' }
  return { view: 'listen', key: 'checkin.next' }
}

function ExpandIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
    </svg>
  )
}

function MoreIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="6" cy="12" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="18" cy="12" r="1.7" />
    </svg>
  )
}

function NoisyIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M3 9c2-2 4 2 6 0s4 2 6 0 4 2 6 0M3 14c2-2 4 2 6 0s4 2 6 0 4 2 6 0M3 19c2-2 4 2 6 0s4 2 6 0 4 2 6 0" />
    </svg>
  )
}

function MuchIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M8 10h.01M16 10h.01M8.5 16c1-1.2 2.2-1.8 3.5-1.8s2.5.6 3.5 1.8" />
    </svg>
  )
}

function QuietIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="7" />
    </svg>
  )
}

function SoundIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10v4h3l4 3V7L7 10H4z" />
      <path d="M16 9.5a4 4 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10" />
    </svg>
  )
}

export function CheckInView({
  haptics,
  mySound,
  mySoundPlaying,
  onQuickNoisy,
  onQuickMuch,
  onQuickQuiet,
  onNext,
  onClose,
  onMenu,
}: {
  haptics: boolean
  mySound: string | null
  mySoundPlaying: boolean
  onQuickNoisy: () => void
  onQuickMuch: () => void
  onQuickQuiet: () => void
  onNext: (view: NextView) => void
  onClose: () => void
  onMenu: () => void
}) {
  const { t, lang } = useT()
  const reduce = useReducedMotion()
  const [picked, setPicked] = useState<MoodId | null>(null)
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const [wide, setWide] = useState(false)

  const pick = (id: MoodId) => {
    setPicked(id)
    const next = [newEntry(id), ...loadEntries()]
    saveEntries(next)
    setSavedAt(Date.now())
  }

  const time = savedAt
    ? new Date(savedAt).toLocaleTimeString(lang === 'ru' ? 'ru-RU' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  const next = nextFor(picked)

  return (
    <section className={`checkin ${wide ? 'is-wide' : ''}`}>
      <header className="checkin-top">
        <button type="button" className="round-btn" aria-label={t('checkin.close')} onClick={onClose}>
          <CloseIcon />
        </button>
        <div className="checkin-head">
          <p className="checkin-kicker">{t('checkin.kicker')}</p>
          <h2 className="checkin-title">{t('checkin.title')}</h2>
        </div>
        <div className="checkin-actions">
          <button
            type="button"
            className="round-btn"
            aria-label={t('checkin.expand')}
            aria-pressed={wide}
            onClick={() => setWide((value) => !value)}
          >
            <ExpandIcon />
          </button>
          <button type="button" className="round-btn" aria-label={t('checkin.menu')} onClick={onMenu}>
            <MoreIcon />
          </button>
        </div>
      </header>

      <div className="quick" role="group" aria-label={t('home.quick')}>
        <button type="button" className="quick-btn" onClick={onQuickNoisy}>
          <span className="quick-icon" aria-hidden="true"><NoisyIcon /></span>
          <span className="quick-text">
            <strong>{t('home.noisy')}</strong>
            <span>{t('home.noisyHint')}</span>
          </span>
        </button>
        <button type="button" className="quick-btn" onClick={onQuickMuch}>
          <span className="quick-icon" aria-hidden="true"><MuchIcon /></span>
          <span className="quick-text">
            <strong>{t('home.much')}</strong>
            <span>{t('home.muchHint')}</span>
          </span>
        </button>
        <button type="button" className="quick-btn" onClick={onQuickQuiet}>
          <span className="quick-icon" aria-hidden="true"><QuietIcon /></span>
          <span className="quick-text">
            <strong>{t('home.quiet')}</strong>
            <span>{t('home.quietHint')}</span>
          </span>
        </button>
        <button
          type="button"
          className={`quick-btn quick-mine ${mySoundPlaying ? 'is-live' : ''}`}
          onClick={onQuickNoisy}
        >
          <span className="quick-icon" aria-hidden="true"><SoundIcon /></span>
          <span className="quick-text">
            <strong>{mySound && mySoundPlaying ? t('home.mySoundOn') : t('home.mySound')}</strong>
            <span>{mySound ? t(`sound.${mySound}`) : t('home.mySoundHint')}</span>
          </span>
        </button>
      </div>

      <p className="quick-or">{t('home.orMood')}</p>

      <div className="mood-grid" role="group" aria-label={t('checkin.title')}>
        {MOODS.map((mood, index) => (
          <motion.button
            key={mood.id}
            type="button"
            className={`mood ${picked === mood.id ? 'is-on' : ''}`}
            aria-pressed={picked === mood.id}
            aria-label={t(`mood.${mood.id}`)}
            aria-describedby={`mood-${mood.id}-alt`}
            initial={reduce ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: reduce ? 0 : 0.03 + index * 0.025 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              if (haptics && 'vibrate' in navigator) navigator.vibrate(8)
              pick(mood.id)
            }}
          >
            <span className="mood-face" style={{ '--tint': mood.tint } as CSSProperties}>
              <img src={mood.img} alt="" width={96} height={96} draggable={false} loading="lazy" />
            </span>
            <span className="mood-name" id={`mood-${mood.id}-name`}>{t(`mood.${mood.id}`)}</span>
            <span className="sr-only" id={`mood-${mood.id}-alt`} lang={lang === 'ru' ? 'en' : 'ru'}>
              {tr(lang === 'ru' ? 'en' : 'ru', `mood.${mood.id}`)}
            </span>
          </motion.button>
        ))}
      </div>

      <div className="checkin-sheet">
        <div className="sheet-panel">
          <span className="sheet-label">{t('checkin.selected')}</span>
          <span className="sheet-value">{picked ? t(`mood.${picked}`) : t('checkin.none')}</span>
          <span className="sheet-hint" role="status" aria-live="polite">
            {time ? `${t('mood.saved')} · ${time}` : t('checkin.hint')}
          </span>
        </div>
        <button
          type="button"
          className="sheet-cta"
          onClick={() => (picked ? onNext(next.view) : onClose())}
        >
          {t(next.key)}
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  )
}
